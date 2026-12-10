import * as XLSX from "xlsx";
import type { ColumnDef, Row } from "./list/types";
import { formatCell } from "./format";

const pad = (n: number) => String(n).padStart(2, "0");

/** {화면명}_{YYYYMMDD}.xlsx — 파일명에 쓸 수 없는 문자는 _ 로 */
export function excelFileName(title: string, d = new Date()): string {
  const safe = title.replace(/[\\/:*?"<>|]/g, "_");
  return `${safe}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.xlsx`;
}

/** 화면 컬럼 헤더(한글)를 첫 행으로 하는 xlsx 버퍼. 금액·숫자는 숫자 셀로 넣는다. */
export function buildWorkbook(title: string, columns: Pick<ColumnDef, "key" | "header" | "format">[], rows: Row[]): Buffer {
  const aoa: unknown[][] = [columns.map((c) => c.header)];
  for (const r of rows) {
    aoa.push(
      columns.map((c) => {
        const v = r[c.key];
        if ((c.format === "money" || c.format === "number") && typeof v === "number") return v;
        if (typeof v === "boolean") return v ? "Y" : "N";
        return formatCell(v, c.format);
      }),
    );
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = columns.map((c) => ({ wch: Math.max(10, c.header.length * 2 + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, title.replace(/[\\/?*[\]:]/g, "_").slice(0, 31));
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
