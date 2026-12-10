import type { FormField } from "./list/types";
import { minutesBetween } from "./format";

/**
 * 필수 항목 중 빠진 것의 라벨 목록. 화면(FormPage)과 서버(승인 요청)가 같은 규칙을 쓴다.
 * fileCounts: 필드별 첨부 개수
 */
export function missingRequired(fields: FormField[], values: Record<string, unknown>, fileCounts: Record<string, number>): string[] {
  const empty = (v: unknown) => v === null || v === undefined || String(v).trim() === "";
  const out: string[] = [];
  for (const f of fields) {
    if (!f.required || f.hidden) continue;
    if (f.enabledWhen && !String(values[f.enabledWhen.key] ?? "").startsWith(f.enabledWhen.startsWith)) continue;
    if (f.type === "file") {
      if ((fileCounts[f.key] ?? 0) < (f.minFiles ?? 1)) out.push(f.label);
    } else if (f.type === "timeRange") {
      const [a, b] = f.keys!;
      if (empty(values[a]) || empty(values[b]) || minutesBetween(String(values[a]), String(values[b])) <= 0) out.push(f.label);
    } else if (empty(values[f.key])) out.push(f.label);
  }
  return out;
}
