const pad = (n: number) => String(n).padStart(2, "0");

export function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fmtDateTime(d: Date): string {
  return `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function fmtMoney(v: unknown): string {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString("ko-KR") : "";
}

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
/** 2026년 12월 10일 목 */
export function fmtKoreanDate(d: Date): string {
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[d.getDay()]}`;
}

export function formatCell(v: unknown, format?: "date" | "datetime" | "money" | "percent" | "number"): string {
  if (v === null || v === undefined || v === "") return "";
  switch (format) {
    case "date":
      return String(v).slice(0, 10);
    case "datetime":
      return String(v).slice(0, 16);
    case "money":
    case "number":
      return fmtMoney(v);
    case "percent":
      return `${v}%`;
    default:
      return String(v);
  }
}

/** "09:00" ~ "10:30" → 90 (종료가 시작보다 이르면 0) */
export function minutesBetween(start: string, end: string): number {
  const m = (t: string) => {
    const [h, mm] = t.split(":").map(Number);
    return h * 60 + mm;
  };
  if (!/^\d{1,2}:\d{2}$/.test(start) || !/^\d{1,2}:\d{2}$/.test(end)) return 0;
  return Math.max(0, m(end) - m(start));
}
