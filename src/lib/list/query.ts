import type { FilterField, Row, ScreenConfig } from "./types";
import { addDays, fmtDate } from "../format";

export const PAGE_SIZES = [10, 20, 30, 40, 50] as const;
export const RANGE_ERROR = "시작일이 종료일보다 늦습니다.";

export type FilterValues = Record<string, string>;

/** 필터 기본값: text/select = "", dateRange = 오늘-1 ~ 오늘+1 */
export function defaultFilterValues(filters: FilterField[], today = new Date()): FilterValues {
  const v: FilterValues = {};
  for (const f of filters) {
    if (f.type === "dateRange") {
      v[f.key + "From"] = f.noDefault ? "" : fmtDate(addDays(today, -1));
      v[f.key + "To"] = f.noDefault ? "" : fmtDate(addDays(today, 1));
    } else v[f.key] = "";
  }
  return v;
}

export function validateRanges(filters: FilterField[], values: FilterValues): string | null {
  for (const f of filters) {
    if (f.type !== "dateRange") continue;
    const a = values[f.key + "From"];
    const b = values[f.key + "To"];
    if (a && b && a > b) return RANGE_ERROR;
  }
  return null;
}

function cmp(a: unknown, b: unknown): number {
  const an = a === null || a === undefined || a === "";
  const bn = b === null || b === undefined || b === "";
  if (an || bn) return an === bn ? 0 : an ? 1 : -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "ko");
}

/** 필터 → 정렬 → 페이지. size=0 이면 전체(엑셀용). */
export function applyQuery<T extends Row>(rows: T[], config: Pick<ScreenConfig, "filters" | "defaultSort">, q: URLSearchParams) {
  let out = rows.filter((row) =>
    config.filters.every((f) => {
      const field = f.field ?? f.key;
      const val = row[field];
      if (f.type === "dateRange") {
        const from = q.get(f.key + "From");
        const to = q.get(f.key + "To");
        if (!from && !to) return true;
        const d = val ? String(val).slice(0, 10) : "";
        if (!d) return false;
        return (!from || d >= from) && (!to || d <= to);
      }
      const want = q.get(f.key);
      if (!want) return true;
      if (f.type === "select") return String(val ?? "") === want;
      return String(val ?? "").toLowerCase().includes(want.toLowerCase());
    }),
  );

  const sort = q.get("sort") || config.defaultSort;
  if (sort) {
    const [key, dir] = sort.split(",");
    const sign = dir === "desc" ? -1 : 1;
    out = [...out].sort((a, b) => cmp(a[key], b[key]) * sign || (a.id - b.id) * sign);
  }

  const total = out.length;
  const size = Number(q.get("size") ?? 10);
  if (size > 0) {
    const page = Math.max(1, Number(q.get("page") ?? 1));
    out = out.slice((page - 1) * size, page * size);
  }
  return { rows: out, total };
}
