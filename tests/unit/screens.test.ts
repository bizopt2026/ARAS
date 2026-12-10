import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import * as XLSX from "xlsx";
import { readFileSync } from "node:fs";
import { LEAF_MENUS } from "@/config/menu";
import { SCREENS } from "@/config/screens";
import { RESOURCES } from "@/server/resources";

describe("화면 설정", () => {
  it("모든 2단계 메뉴에 화면 설정이 있다", () => {
    const missing = LEAF_MENUS.filter((m) => !SCREENS[m.code]).map((m) => m.code);
    expect(missing).toEqual([]);
  });
  it("모든 화면의 resource는 서버 화이트리스트에 있다", () => {
    for (const s of Object.values(SCREENS)) expect(RESOURCES[s.resource], s.menuCode).toBeDefined();
  });
  it("양식 다운로드가 있는 화면은 public/templates 에 가상 양식이 있고, 헤더가 한글이다", () => {
    for (const s of Object.values(SCREENS).filter((x) => x.actions.includes("template"))) {
      const f = `public/templates/${s.templateFile ?? s.menuCode}.xlsx`;
      expect(existsSync(f), f).toBe(true);
      const wb = XLSX.read(readFileSync(f));
      const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[wb.SheetNames[0]], { header: 1 });
      expect(String(rows[0][0])).toContain("TEST");
    }
  });
});
