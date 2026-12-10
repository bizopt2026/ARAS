"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import type { FormField, Row, ScreenConfig } from "@/lib/list/types";
import { fmtDate, fmtMoney, minutesBetween } from "@/lib/format";
import { canDelete, canEdit, canTransition, type ApprovalStatus } from "@/lib/workflow";
import { detailTransitions } from "@/lib/transitions";
import FileUpload, { type Attachment } from "./FileUpload";
import { useRole } from "../useRole";

type Options = {
  projects: { id: number; code: string; name: string; hq: string; dept: string; bm: string; area: string; startDate?: string; endDate?: string; amount?: number; pmName: string }[];
  sites: { id: number; projectId: number; name: string }[];
  partners: { id: number; name: string }[];
};

type Values = Record<string, string>;

function initialValues(fields: FormField[]): Values {
  const v: Values = {};
  for (const f of fields) {
    if (f.type === "file") continue;
    if (f.type === "timeRange") {
      const [a, b] = f.keys!;
      v[a] = "09:00";
      v[b] = "10:00";
      continue;
    }
    v[f.key] = f.defaultValue !== undefined ? String(f.defaultValue) : f.type === "date" ? fmtDate(new Date()) : "";
  }
  return v;
}

export default function FormPage({ config, id, listHref }: { config: ScreenConfig; id?: number; listHref: string }) {
  const router = useRouter();
  const role = useRole();
  const fields = useMemo(() => config.formFields ?? [], [config.formFields]);
  const [values, setValues] = useState<Values>(() => initialValues(fields));
  const [record, setRecord] = useState<Row | null>(null);
  const [opts, setOpts] = useState<Options>({ projects: [], sites: [], partners: [] });
  const [files, setFiles] = useState<Record<string, File[]>>({});
  const [existing, setExisting] = useState<Attachment[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const q = `screen=${config.menuCode}`;
  const ownerModel = config.resource === "riskFirst" ? "riskAssessment" : config.resource;

  useEffect(() => {
    fetch("/api/options")
      .then((r) => r.json())
      .then(setOpts)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetch(`/api/${config.resource}/${id}?${q}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((row: Row | null) => {
        if (!row || cancelled) return;
        setRecord(row);
        setAnswer(String(row.answer ?? ""));
        setValues((v) => {
          const n = { ...v };
          for (const k of Object.keys(n)) if (row[k] !== undefined && row[k] !== null) n[k] = String(row[k]);
          return n;
        });
        fetch(`/api/files?ownerType=${ownerModel}&ownerId=${row.realId ?? row.id}`)
          .then((r) => r.json())
          .then((list) => !cancelled && setExisting(list));
      });
    return () => {
      cancelled = true;
    };
  }, [id, config.resource, q, ownerModel]);

  const approval = (record?.approvalStatus as ApprovalStatus | null | undefined) ?? null;
  const locked = !!record && config.approval === "approval" && !canEdit({ approvalStatus: approval });
  const readOnly = config.readOnly || locked || (!!record && config.approval === "quality" && record.status !== "임시저장");
  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));

  const project = opts.projects.find((p) => String(p.id) === values.projectId);
  const sites = opts.sites.filter((s) => String(s.projectId) === values.projectId);

  const validate = (strict: boolean) => {
    const errs: string[] = [];
    if (!strict) {
      if (fields.some((f) => f.type === "project") && !values.projectId) errs.push("프로젝트명을 선택하세요.");
      return errs;
    }
    for (const f of fields) {
      if (!f.required || f.hidden) continue;
      if (f.enabledWhen && !String(values[f.enabledWhen.key] ?? "").startsWith(f.enabledWhen.startsWith)) continue;
      if (f.type === "file") {
        const n = (files[f.key]?.length ?? 0) + existing.filter((a) => a.field === f.key).length;
        if (n < (f.minFiles ?? 1)) errs.push(`${f.label}을(를) ${f.minFiles ?? 1}개 이상 첨부하세요.`);
      } else if (f.type === "timeRange") {
        const [a, b] = f.keys!;
        if (!values[a] || !values[b]) errs.push(`${f.label}을(를) 입력하세요.`);
        else if (minutesBetween(values[a], values[b]) <= 0) errs.push(`${f.label}: 종료 시간이 시작 시간보다 늦어야 합니다.`);
      } else if (!String(values[f.key] ?? "").trim()) errs.push(`${f.label}을(를) 입력하세요.`);
    }
    return errs;
  };

  const submit = async (writeStatus?: "임시저장" | "작성완료") => {
    const errs = validate(writeStatus !== "임시저장");
    setErrors(errs);
    if (errs.length) return;
    setBusy(true);
    try {
      const body: Record<string, unknown> = { ...values };
      if (writeStatus) body.writeStatus = writeStatus;
      if (config.resource === "riskFirst" && id) body.projectId = id;
      const recordExists = !!record && (config.resource !== "riskFirst" || record.registered === "등록");
      const res = recordExists
        ? await fetch(`/api/${config.resource}/${id}?${q}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
        : await fetch(`/api/${config.resource}?${q}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const saved = await res.json();
      if (!res.ok) return setErrors([saved.error ?? "저장하지 못했습니다."]);
      for (const [field, list] of Object.entries(files)) {
        if (!list.length) continue;
        const fd = new FormData();
        fd.set("ownerType", ownerModel);
        fd.set("ownerId", String(saved.id));
        fd.set("field", field);
        list.forEach((f) => fd.append("files", f));
        const up = await fetch("/api/files", { method: "POST", body: fd });
        if (!up.ok) return setErrors([(await up.json()).error ?? "첨부 파일을 올리지 못했습니다."]);
      }
      // 작성완료: 저장·첨부가 끝난 뒤 승인 요청(서버가 필수 항목·첨부를 다시 확인한다)
      if (writeStatus === "작성완료" && config.approval === "approval" && role && canTransition(approval, "요청", role)) {
        const target = config.resource === "riskFirst" ? id : saved.id;
        const tr = await fetch(`/api/${config.resource}/${target}/transition?${q}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to: "요청" }) });
        if (!tr.ok) return setErrors([(await tr.json()).error ?? "승인 요청하지 못했습니다."]);
      }
      router.push(listHref);
    } finally {
      setBusy(false);
    }
  };

  const transition = async (to: string) => {
    if (!confirm(`'${to}' 처리하시겠습니까?`)) return;
    const res = await fetch(`/api/${config.resource}/${id}/transition?${q}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to }) });
    if (!res.ok) return setErrors([(await res.json()).error ?? "처리하지 못했습니다."]);
    router.push(listHref);
  };

  const remove = async () => {
    if (!confirm("삭제하시겠습니까?")) return;
    const res = await fetch(`/api/${config.resource}?${q}`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: [id] }) });
    if (!res.ok) return setErrors([(await res.json()).error ?? "삭제하지 못했습니다."]);
    router.push(listHref);
  };

  const saveAnswer = async () => {
    const res = await fetch(`/api/boardPost/${id}/answer?${q}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answer }) });
    if (!res.ok) return setErrors([(await res.json()).error ?? "답변을 저장하지 못했습니다."]);
    setRecord((r) => (r ? { ...r, answer } : r));
    setNotice("답변이 저장되었습니다.");
  };

  const renderField = (f: FormField) => {
    const id = `ff-${f.key}`;
    const dis = readOnly || (!!f.enabledWhen && !String(values[f.enabledWhen.key] ?? "").startsWith(f.enabledWhen.startsWith));
    switch (f.type) {
      case "textarea":
        return <textarea id={id} aria-label={f.label} disabled={dis} className="input h-32 py-1.5" value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} />;
      case "select":
        return (
          <select id={id} aria-label={f.label} disabled={dis} className="input max-w-sm" value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)}>
            <option value="">선택</option>
            {f.options?.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        );
      case "radio":
        return (
          <div role="radiogroup" aria-label={f.label} className="grid grid-cols-2 gap-x-6 gap-y-1.5 py-1">
            {f.options?.map((o) => (
              <label key={o} className="flex items-center gap-1.5 text-[13px]">
                <input type="radio" name={f.key} value={o} disabled={dis} checked={values[f.key] === o} onChange={() => set(f.key, o)} />
                {o}
              </label>
            ))}
          </div>
        );
      case "timeRange": {
        const [a, b] = f.keys!;
        return (
          <div className="flex items-center gap-2">
            <input type="time" aria-label={`${f.label} 시작`} disabled={dis} className="input w-32" value={values[a] ?? ""} onChange={(e) => set(a, e.target.value)} />
            <span>~</span>
            <input type="time" aria-label={`${f.label} 종료`} disabled={dis} className="input w-32" value={values[b] ?? ""} onChange={(e) => set(b, e.target.value)} />
            <span data-testid="edu-minutes" className="text-[13px] text-brand">
              ({minutesBetween(values[a] ?? "", values[b] ?? "")} 분)
            </span>
          </div>
        );
      }
      case "project":
        return (
          <div className="w-full">
            <select
              id={id}
              aria-label={f.label}
              disabled={dis || (config.resource === "riskFirst" && !!id)}
              className="input max-w-xl"
              value={values.projectId ?? ""}
              onChange={(e) => setValues((s) => ({ ...s, projectId: e.target.value, siteId: "" }))}
            >
              <option value="">프로젝트 선택</option>
              {opts.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name}
                </option>
              ))}
            </select>
            {f.showInfo && project && (
              <dl data-testid="project-info" className="mt-2 grid grid-cols-4 gap-x-4 gap-y-1 rounded bg-label p-3 text-[12.5px]">
                {[
                  ["본부", project.hq],
                  ["수행팀", project.dept],
                  ["BM", project.bm],
                  ["사업영역", project.area],
                  ["착공일", project.startDate],
                  ["준공일", project.endDate],
                  ["수주(예상)금액", fmtMoney(project.amount)],
                  ["수행PM", project.pmName],
                ].map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <dt className="text-gray-500">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        );
      case "site":
        return (
          <select id={id} aria-label={f.label} disabled={dis || !values.projectId} className="input max-w-sm" value={values.siteId ?? ""} onChange={(e) => set("siteId", e.target.value)}>
            <option value="">{values.projectId ? "사업장 선택" : "프로젝트를 먼저 선택하세요"}</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        );
      case "partner":
        return (
          <select id={id} aria-label={f.label} disabled={dis} className="input max-w-sm" value={values.partnerId ?? ""} onChange={(e) => set("partnerId", e.target.value)}>
            <option value="">파트너사 선택</option>
            {opts.partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        );
      case "file":
        return (
          <FileUpload
            id={id}
            label={f.label}
            accept={f.accept}
            disabled={readOnly}
            files={files[f.key] ?? []}
            existing={existing.filter((a) => a.field === f.key)}
            onFiles={(list) => setFiles((s) => ({ ...s, [f.key]: list }))}
            onRemoveExisting={async (aid) => {
              await fetch(`/api/files/${aid}`, { method: "DELETE" });
              setExisting((e) => e.filter((a) => a.id !== aid));
            }}
          />
        );
      default:
        return (
          <div className="flex items-center gap-2">
            <input
              id={id}
              aria-label={f.label}
              disabled={dis}
              type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "time" ? "time" : "text"}
              min={f.type === "number" ? 0 : undefined}
              className={clsx("input", f.type === "number" ? "w-28" : f.type === "date" ? "w-44" : f.wide ? "" : "max-w-xl")}
              value={values[f.key] ?? ""}
              placeholder={f.placeholder}
              onChange={(e) => set(f.key, e.target.value)}
            />
            {f.suffix && <span className="text-[13px] text-gray-600">{f.suffix}</span>}
          </div>
        );
    }
  };

  const transitions = record && role && id ? detailTransitions(config, record, role) : [];
  const deletable = !!record && config.actions.includes("delete") && (config.approval !== "approval" || canDelete({ approvalStatus: approval }));
  const mode = config.submitMode ?? "write";
  const title = id ? `${config.title} 상세` : config.formTitle ?? `${config.title} 등록`;

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{title}</h1>
      <section className="card p-5">
        {record && (!!config.approval || !!record.writeStatus) && (
          <div className="mb-3 flex gap-2 text-[13px]" data-testid="status-line">
            {record.writeStatus ? <span className="badge bg-gray-100 text-gray-700">작성구분: {String(record.writeStatus)}</span> : null}
            {config.approval === "approval" && <span className="badge bg-blue-50 text-brand">승인상태: {String(record.approvalStatus ?? "미요청")}</span>}
            {config.approval === "quality" && <span className="badge bg-blue-50 text-brand">상태: {String(record.status)}</span>}
            {config.approval === "voice" && (
              <span className="badge bg-blue-50 text-brand">
                상태: {String(record.state)} {record.actionStatus ? `/ ${String(record.actionStatus)}` : ""}
              </span>
            )}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
          className="overflow-hidden rounded border border-line"
        >
          {fields
            .filter((f) => !f.hidden)
            .map((f) => (
              <div key={f.key} className="flex border-b border-line last:border-b-0">
                <label htmlFor={`ff-${f.key}`} className="flex w-44 shrink-0 items-start bg-label px-3 py-2.5 text-[13px] font-medium text-gray-700">
                  {f.label}
                  {f.required && <span className="ml-0.5 text-red-600">*</span>}
                </label>
                <div className="flex flex-1 items-center px-3 py-2">{renderField(f)}</div>
              </div>
            ))}
        </form>

        {config.detailExtra === "answer" && record && (
          <div className="mt-5 rounded border border-line p-4">
            <h3 className="mb-2 font-bold">답변</h3>
            {role === "ADMIN" ? (
              <>
                <textarea aria-label="답변" className="input h-24 py-1.5" value={answer} onChange={(e) => setAnswer(e.target.value)} />
                <div className="mt-2 flex items-center justify-end gap-3">
                  {notice && <span className="text-[13px] text-green-700">{notice}</span>}
                  <button type="button" className="btn btn-primary" onClick={saveAnswer}>
                    답변 저장
                  </button>
                </div>
              </>
            ) : (
              <p data-testid="answer" className="text-[13px] whitespace-pre-wrap text-gray-700">
                {record.answer ? String(record.answer) : "아직 답변이 없습니다."}
              </p>
            )}
          </div>
        )}

        {errors.length > 0 && (
          <ul role="alert" data-testid="form-errors" className="mt-4 list-disc rounded bg-red-50 py-2 pr-3 pl-7 text-[13px] text-red-700">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex items-center justify-center gap-2">
          <button type="button" className="btn btn-gray w-24" onClick={() => router.push(listHref)}>
            {readOnly ? "목록" : "취소"}
          </button>
          {deletable && (
            <button type="button" className="btn btn-danger w-24" onClick={remove}>
              삭제
            </button>
          )}
          {!readOnly && mode === "write" && (
            <>
              <button type="button" disabled={busy} className="btn btn-line w-24" onClick={() => submit("임시저장")}>
                임시저장
              </button>
              <button type="button" disabled={busy} className="btn btn-primary w-24" onClick={() => submit("작성완료")}>
                작성완료
              </button>
            </>
          )}
          {!readOnly && mode === "save" && (
            <button type="button" disabled={busy} className="btn btn-primary w-24" onClick={() => submit()}>
              저장
            </button>
          )}
          {transitions.map((t) => (
            <button key={t.to} type="button" className={clsx("btn w-24", t.tone === "danger" ? "btn-danger" : t.tone === "primary" ? "btn-primary" : "btn-line")} onClick={() => transition(t.to)}>
              {t.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
