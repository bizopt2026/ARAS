"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { RowSelectionState } from "@tanstack/react-table";
import type { Row, ScreenConfig } from "@/lib/list/types";
import { defaultFilterValues, validateRanges, type FilterValues } from "@/lib/list/query";
import FilterPanel from "./FilterPanel";
import DataGrid from "./DataGrid";
import Pagination from "./Pagination";
import { listGuards } from "./guards";

type Query = { filters: FilterValues; page: number; size: number; sort: string };

function filterKeys(config: ScreenConfig) {
  return config.filters.flatMap((f) => (f.type === "dateRange" ? [f.key + "From", f.key + "To"] : [f.key]));
}

function fromUrl(config: ScreenConfig, sp: URLSearchParams): Query {
  const keys = filterKeys(config);
  const hasAny = keys.some((k) => sp.has(k));
  const filters = hasAny ? Object.fromEntries(keys.map((k) => [k, sp.get(k) ?? ""])) : defaultFilterValues(config.filters);
  return {
    filters,
    page: Number(sp.get("page") ?? 1) || 1,
    size: Number(sp.get("size") ?? 10) || 10,
    sort: sp.get("sort") ?? config.defaultSort ?? "",
  };
}

export function toSearch(config: ScreenConfig, q: Query, extra: Record<string, string> = {}): URLSearchParams {
  const sp = new URLSearchParams();
  for (const k of filterKeys(config)) sp.set(k, q.filters[k] ?? "");
  sp.set("page", String(q.page));
  sp.set("size", String(q.size));
  if (q.sort) sp.set("sort", q.sort);
  for (const [k, v] of Object.entries(extra)) sp.set(k, v);
  return sp;
}

export default function ListPage({ config, role }: { config: ScreenConfig; role?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlKey = searchParams.toString();

  const [query, setQuery] = useState<Query>(() => fromUrl(config, searchParams));
  const [draft, setDraft] = useState<FilterValues>(query.filters);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{ rows: Row[]; total: number }>({ rows: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [reload, setReload] = useState(0);
  const lastPushed = useRef<string>("");

  // 뒤로가기/앞으로가기 등 URL이 바뀌면 상태를 맞춘다.
  useEffect(() => {
    if (urlKey && urlKey !== lastPushed.current) {
      const q = fromUrl(config, new URLSearchParams(urlKey));
      setQuery(q);
      setDraft(q.filters);
    }
  }, [urlKey, config]);

  const apply = useCallback(
    (q: Query) => {
      setQuery(q);
      setSelection({});
      const qs = toSearch(config, q).toString();
      lastPushed.current = qs;
      router.replace(`${pathname}?${qs}`, { scroll: false });
    },
    [config, pathname, router],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const sp = toSearch(config, query, { screen: config.menuCode });
    fetch(`/api/${config.resource}?${sp.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setData({ rows: d.rows ?? [], total: d.total ?? 0 });
      })
      .catch(() => !cancelled && setData({ rows: [], total: 0 }))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [config, query, reload]);

  const onSearch = () => {
    const err = validateRanges(config.filters, draft);
    setError(err);
    if (err) return;
    apply({ ...query, filters: draft, page: 1 });
  };
  const onReset = () => {
    setError(null);
    setDraft(defaultFilterValues(config.filters));
  };

  const selectedRows = useMemo(() => data.rows.filter((r) => selection[String(r.id)]), [data.rows, selection]);
  const label = (a: keyof NonNullable<ScreenConfig["labels"]>, d: string) => config.labels?.[a] ?? d;

  const onDelete = async () => {
    if (selectedRows.length === 0) return alert("삭제할 항목을 선택하세요.");
    const blocked = listGuards.deleteBlocked(config, selectedRows);
    if (blocked) return alert(blocked);
    if (!confirm(`선택한 ${selectedRows.length}건을 삭제하시겠습니까?`)) return;
    const res = await fetch(`/api/${config.resource}?screen=${config.menuCode}`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: selectedRows.map((r) => r.id) }) });
    if (!res.ok) return alert((await res.json()).error ?? "삭제하지 못했습니다.");
    setReload((n) => n + 1);
    setSelection({});
  };

  const onSetNoWork = async () => {
    if (selectedRows.length === 0) return alert("변경할 항목을 선택하세요.");
    const res = await fetch(`/api/${config.resource}/bulk?screen=${config.menuCode}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: selectedRows.map((r) => r.id), set: { hasWork: "작업없음" } }),
    });
    if (!res.ok) return alert((await res.json()).error ?? "변경하지 못했습니다.");
    setReload((n) => n + 1);
    setSelection({});
  };

  const excelHref = `/api/${config.resource}/excel?${toSearch(config, query, { screen: config.menuCode }).toString()}`;

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{config.title}</h1>
      <FilterPanel filters={config.filters} values={draft} onChange={setDraft} onSearch={onSearch} onReset={onReset} error={error} />
      {config.notice && <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-[13px] text-blue-800">{config.notice}</div>}
      {config.extraNotice && <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-[13px] text-blue-800">{config.extraNotice}</div>}
      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold">
            {config.title}
            <span data-testid="list-count" className="ml-1 text-brand">
              ({data.total.toLocaleString("ko-KR")})
            </span>
          </h2>
          <div className="flex gap-1.5">
            {config.actions.includes("setNoWork") && (
              <button className="btn btn-line" onClick={onSetNoWork}>
                작업없음으로 변경
              </button>
            )}
            {config.actions.includes("delete") && (
              <button className="btn btn-danger" onClick={onDelete}>
                {label("delete", "삭제")}
              </button>
            )}
            {config.actions.includes("add") && (
              <a className="btn btn-primary" href={`${pathname}/add`}>
                {label("add", "등록")}
              </a>
            )}
            {config.actions.includes("write") && (
              <a className="btn btn-primary" href={`${pathname}/add`}>
                {label("write", "글쓰기")}
              </a>
            )}
            {config.actions.includes("template") && (
              <a className="btn btn-line" href={`/templates/${config.templateFile ?? config.menuCode}.xlsx`} download>
                {label("template", "양식 다운로드")}
              </a>
            )}
            {config.actions.includes("excel") && (
              <a className="btn btn-line" href={excelHref} download>
                {label("excel", "엑셀 다운로드")}
              </a>
            )}
          </div>
        </div>
        <DataGrid
          columns={config.columns}
          rows={data.rows}
          checkable={config.checkable}
          sort={query.sort}
          onSort={(sort) => apply({ ...query, sort, page: 1 })}
          selection={selection}
          onSelection={setSelection}
          onOpen={config.readOnly ? undefined : (r) => router.push(`${pathname}/${r.id}`)}
          rowTone={config.rowTone}
          rowNumberStart={config.rowNumber ? data.total - (query.page - 1) * query.size : undefined}
          loading={loading}
        />
        <Pagination page={query.page} size={query.size} total={data.total} onPage={(page) => apply({ ...query, page })} onSize={(size) => apply({ ...query, size, page: 1 })} />
      </section>
      {role && <span hidden data-role={role} />}
    </div>
  );
}
