"use client";

import { useEffect, useMemo, useState } from "react";
import { CODES } from "@/config/codes";

type Project = { id: number; code: string; name: string; bm: string; area: string };
type Code = { id: number; major: string; minor: string };
type EditRow = { key: string; id?: number; major: string; minor: string };

const EMPTY = { name: "", code: "", bm: "", area: "" };
let seq = 0;

/** 공정분류설정(W06S02): 좌측 저장된 공정분류 / 우측 편집 */
export default function ProcessCodePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [filter, setFilter] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [projectId, setProjectId] = useState("");
  const [codes, setCodes] = useState<Code[]>([]);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [edit, setEdit] = useState<EditRow[]>([]);
  const [removed, setRemoved] = useState<number[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/options")
      .then((r) => r.json())
      .then((d) => setProjects(d.projects));
  }, []);

  const load = (pid: string) => {
    setChecked(new Set());
    setEdit([]);
    setRemoved([]);
    if (!pid) return setCodes([]);
    fetch(`/api/process-codes?projectId=${pid}`)
      .then((r) => r.json())
      .then(setCodes);
  };

  const shown = useMemo(
    () =>
      projects.filter(
        (p) => p.name.includes(applied.name) && p.code.includes(applied.code) && (!applied.bm || p.bm === applied.bm) && (!applied.area || p.area === applied.area),
      ),
    [projects, applied],
  );

  const toggle = (c: Code) => {
    const next = new Set(checked);
    if (next.has(c.id)) {
      next.delete(c.id);
      setEdit((e) => e.filter((r) => r.id !== c.id));
    } else {
      next.add(c.id);
      setEdit((e) => [...e, { key: `c${c.id}`, id: c.id, major: c.major, minor: c.minor }]);
    }
    setChecked(next);
  };

  const save = async () => {
    setMsg(null);
    if (!projectId) return setMsg({ ok: false, text: "프로젝트를 선택하세요." });
    const res = await fetch("/api/process-codes", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: Number(projectId), rows: edit.map(({ id, major, minor }) => ({ id, major, minor })), removed }),
    });
    if (!res.ok) return setMsg({ ok: false, text: (await res.json()).error });
    setMsg({ ok: true, text: "저장되었습니다." });
    load(projectId);
  };

  const label = "flex w-32 shrink-0 items-center bg-label px-3 text-[13px] font-medium text-gray-600";
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">공정분류설정</h1>
      <form
        className="card mb-4 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(filter);
        }}
      >
        <div className="grid grid-cols-2 overflow-hidden rounded border border-line">
          {(
            [
              ["name", "프로젝트명"],
              ["code", "프로젝트코드"],
            ] as const
          ).map(([k, l]) => (
            <div key={k} className="flex min-h-11 border-b border-line odd:border-r">
              <label htmlFor={`pc-${k}`} className={label}>
                {l}
              </label>
              <div className="flex flex-1 items-center px-2">
                <input id={`pc-${k}`} className="input" value={filter[k]} onChange={(e) => setFilter({ ...filter, [k]: e.target.value })} />
              </div>
            </div>
          ))}
          {(
            [
              ["bm", "BM", CODES.BM],
              ["area", "사업영역", CODES.AREA],
            ] as const
          ).map(([k, l, opts]) => (
            <div key={k} className="flex min-h-11 odd:border-r odd:border-line">
              <label htmlFor={`pc-${k}`} className={label}>
                {l}
              </label>
              <div className="flex flex-1 items-center px-2">
                <select id={`pc-${k}`} className="input" value={filter[k]} onChange={(e) => setFilter({ ...filter, [k]: e.target.value })}>
                  <option value="">전체</option>
                  {opts.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-gray w-20"
            onClick={() => {
              setFilter(EMPTY);
              setApplied(EMPTY);
              setProjectId("");
              load("");
            }}
          >
            초기화
          </button>
          <button className="btn btn-primary w-20">검색</button>
        </div>
      </form>

      <section className="card p-4">
        <div className="mb-3 flex items-center gap-3">
          <label htmlFor="pc-project" className="text-[13px] font-bold">
            프로젝트
          </label>
          <select
            id="pc-project"
            aria-label="프로젝트 선택"
            className="input max-w-xl"
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              load(e.target.value);
            }}
          >
            <option value="">프로젝트 선택 ({shown.length})</option>
            {shown.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.code}] {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <h2 className="mb-2 text-[14px] font-bold">공정분류 ({codes.length})</h2>
            <table className="w-full border border-line text-[13px]">
              <thead className="bg-label">
                <tr>
                  <th className="h-9 w-14">선택</th>
                  <th>공정대분류</th>
                  <th>공정중분류</th>
                </tr>
              </thead>
              <tbody>
                {codes.length === 0 && (
                  <tr>
                    <td colSpan={3} className="h-20 text-center text-gray-500">
                      {projectId ? "등록된 공정분류가 없습니다." : "프로젝트를 선택하세요."}
                    </td>
                  </tr>
                )}
                {codes.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <td className="h-9 text-center">
                      <input type="checkbox" aria-label={`${c.major} ${c.minor} 선택`} checked={checked.has(c.id)} onChange={() => toggle(c)} />
                    </td>
                    <td className="text-center">{c.major}</td>
                    <td className="text-center">{c.minor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[14px] font-bold">편집</h2>
              <button type="button" className="btn btn-line" disabled={!projectId} onClick={() => setEdit((e) => [...e, { key: `n${++seq}`, major: "", minor: "" }])}>
                추가
              </button>
            </div>
            <table className="w-full border border-line text-[13px]">
              <thead className="bg-label">
                <tr>
                  <th className="h-9">공정대분류</th>
                  <th>공정중분류</th>
                  <th className="w-16">삭제</th>
                </tr>
              </thead>
              <tbody>
                {edit.length === 0 && (
                  <tr>
                    <td colSpan={3} className="h-20 text-center text-gray-500">
                      왼쪽에서 선택하거나 [추가]를 누르세요.
                    </td>
                  </tr>
                )}
                {edit.map((r, i) => (
                  <tr key={r.key} className="border-t border-line">
                    <td className="p-1">
                      <input
                        className="input"
                        aria-label={r.id ? `공정대분류 ${i + 1}` : "새 공정대분류"}
                        value={r.major}
                        onChange={(e) => setEdit((list) => list.map((x) => (x.key === r.key ? { ...x, major: e.target.value } : x)))}
                      />
                    </td>
                    <td className="p-1">
                      <input
                        className="input"
                        aria-label={r.id ? `공정중분류 ${i + 1}` : "새 공정중분류"}
                        value={r.minor}
                        onChange={(e) => setEdit((list) => list.map((x) => (x.key === r.key ? { ...x, minor: e.target.value } : x)))}
                      />
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className="text-red-600"
                        onClick={() => {
                          if (r.id) setRemoved((x) => [...x, r.id!]);
                          setEdit((list) => list.filter((x) => x.key !== r.key));
                        }}
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex items-center justify-end gap-2">
              {msg && <span className={msg.ok ? "mr-auto text-[13px] text-green-700" : "mr-auto text-[13px] text-red-600"}>{msg.text}</span>}
              <button type="button" className="btn btn-gray" onClick={() => load(projectId)}>
                취소
              </button>
              <button type="button" className="btn btn-primary" onClick={save}>
                선택항목 저장
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
