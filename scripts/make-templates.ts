/**
 * 양식 다운로드용 가상 양식(public/templates/*.xlsx)을 만든다.
 * 원본 양식을 복사하지 않고, 화면 등록 폼 항목으로 빈 표를 만든다.
 *   npm run templates
 */
import { mkdirSync, writeFileSync } from "node:fs";
import * as XLSX from "xlsx";
import { SCREENS } from "../src/config/screens";

mkdirSync("public/templates", { recursive: true });
for (const s of Object.values(SCREENS).filter((x) => x.actions.includes("template"))) {
  const fields = (s.formFields ?? []).filter((f) => f.type !== "file" && !f.hidden).map((f) => f.label);
  const aoa: (string | null)[][] = [
    [`[TEST] ${s.title} 양식 — 테스트용 가상 양식입니다`],
    [],
    ["No", ...fields, "비고"],
    ...Array.from({ length: 10 }, (_, i) => [String(i + 1), ...fields.map(() => null), null]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [{ wch: 6 }, ...fields.map((f) => ({ wch: Math.max(12, f.length * 2 + 2) })), { wch: 20 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "양식");
  const file = `public/templates/${s.templateFile ?? s.menuCode}.xlsx`;
  writeFileSync(file, XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
  console.log("wrote", file);
}
