import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { buildWorkbook, excelFileName } from "@/lib/excel";

describe("엑셀", () => {
  const columns = [
    { key: "code", header: "프로젝트코드" },
    { key: "name", header: "프로젝트명" },
    { key: "amount", header: "수주(예상)금액", format: "money" as const },
  ];
  it("1,200행: 첫 행이 한글 헤더, 행 수 1,201", () => {
    const rows = Array.from({ length: 1200 }, (_, i) => ({ id: i + 1, code: `P${i}`, name: `테스트 한글 ${i}`, amount: 1000 * i }));
    const buf = buildWorkbook("프로젝트관리", columns, rows);
    const wb = XLSX.read(buf);
    const data = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0]], { header: 1 });
    expect(data[0]).toEqual(["프로젝트코드", "프로젝트명", "수주(예상)금액"]);
    expect(data.length).toBe(1201);
    expect(data[1200][1]).toBe("테스트 한글 1199");
    expect(wb.SheetNames[0]).toBe("프로젝트관리");
  });
  it("파일명 {화면명}_{YYYYMMDD}.xlsx", () => {
    expect(excelFileName("프로젝트관리", new Date(2026, 11, 10))).toBe("프로젝트관리_20261210.xlsx");
  });
  it("화면명의 파일명 금지 문자 치환", () => {
    expect(excelFileName("품질평가/이력 관리", new Date(2026, 0, 2))).toBe("품질평가_이력 관리_20260102.xlsx");
  });
});
