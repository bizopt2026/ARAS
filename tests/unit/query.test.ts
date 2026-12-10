import { describe, it, expect } from "vitest";
import { applyQuery, validateRanges } from "@/lib/list/query";
import type { ScreenConfig } from "@/lib/list/types";

const cfg: ScreenConfig = {
  menuCode: "T", title: "T", resource: "project", actions: [], checkable: false,
  filters: [
    { key: "name", label: "이름", type: "text" },
    { key: "bm", label: "BM", type: "select", options: ["무선", "유선"] },
    { key: "createdAt", label: "등록일", type: "dateRange" },
  ],
  columns: [{ key: "name", header: "이름" }],
};
const rows = [
  { id: 1, name: "테스트 가", bm: "무선", createdAt: "2026-12-01" },
  { id: 2, name: "테스트 나", bm: "유선", createdAt: "2026-12-05 10:00" },
  { id: 3, name: "다른 다", bm: "무선", createdAt: "2026-12-09" },
];

describe("applyQuery", () => {
  it("text 포함 · select 일치 · 기간(일시 포함) 필터", () => {
    expect(applyQuery(rows, cfg, new URLSearchParams("name=테스트")).total).toBe(2);
    expect(applyQuery(rows, cfg, new URLSearchParams("bm=무선")).rows.map((r) => r.id)).toEqual([1, 3]);
    expect(applyQuery(rows, cfg, new URLSearchParams("createdAtFrom=2026-12-05&createdAtTo=2026-12-05")).rows.map((r) => r.id)).toEqual([2]);
  });
  it("정렬·페이지", () => {
    const r = applyQuery(rows, cfg, new URLSearchParams("sort=createdAt,desc&size=2&page=1"));
    expect(r.rows.map((x) => x.id)).toEqual([3, 2]);
    expect(r.total).toBe(3);
  });
  it("숫자 정렬은 숫자 기준", () => {
    const n = [{ id: 1, v: 10 }, { id: 2, v: 9 }];
    expect(applyQuery(n, cfg, new URLSearchParams("sort=v,asc")).rows.map((x) => x.id)).toEqual([2, 1]);
  });
  it("기간 역전 검증", () => {
    expect(validateRanges(cfg.filters, { createdAtFrom: "2026-12-10", createdAtTo: "2026-12-01" })).toBe("시작일이 종료일보다 늦습니다.");
    expect(validateRanges(cfg.filters, { createdAtFrom: "2026-12-01", createdAtTo: "2026-12-10" })).toBeNull();
  });
});
