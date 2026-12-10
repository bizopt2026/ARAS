"use client";

import type { FilterField } from "@/lib/list/types";
import type { FilterValues } from "@/lib/list/query";

type Props = {
  filters: FilterField[];
  values: FilterValues;
  onChange: (update: (prev: FilterValues) => FilterValues) => void;
  onSearch: () => void;
  onReset: () => void;
  error?: string | null;
};

export default function FilterPanel({ filters, values, onChange, onSearch, onReset, error }: Props) {
  const set = (k: string, v: string) => onChange((prev) => ({ ...prev, [k]: v }));
  if (filters.length === 0) return null;
  return (
    <form
      className="card mb-4 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
    >
      <div className="grid grid-cols-2 overflow-hidden rounded border border-line">
        {filters.map((f) => {
          const id = `f-${f.key}`;
          return (
            <div key={f.key} className="flex min-h-11 border-b border-line odd:border-r [&:nth-last-child(-n+2)]:border-b-0">
              <label htmlFor={f.type === "dateRange" ? `${id}-from` : id} className="flex w-36 shrink-0 items-center bg-label px-3 text-[13px] font-medium text-gray-600">
                {f.label}
              </label>
              <div className="flex flex-1 items-center gap-1.5 bg-white px-2 py-1.5">
                {f.type === "text" && <input id={id} aria-label={f.label} className="input" value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />}
                {f.type === "select" && (
                  <select id={id} aria-label={f.label} className="input" value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)}>
                    <option value="">{f.allLabel ?? "전체"}</option>
                    {f.options?.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                )}
                {f.type === "dateRange" && (
                  <>
                    <input id={`${id}-from`} type="date" aria-label={`${f.label} 시작`} className="input" value={values[f.key + "From"] ?? ""} onChange={(e) => set(f.key + "From", e.target.value)} />
                    <span className="text-gray-400">~</span>
                    <input type="date" aria-label={`${f.label} 종료`} className="input" value={values[f.key + "To"] ?? ""} onChange={(e) => set(f.key + "To", e.target.value)} />
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        {error && (
          <p role="alert" className="mr-auto text-[13px] font-medium text-red-600">
            {error}
          </p>
        )}
        <button type="button" className="btn btn-gray w-20" onClick={onReset}>
          초기화
        </button>
        <button type="submit" className="btn btn-primary w-20">
          검색
        </button>
      </div>
    </form>
  );
}
