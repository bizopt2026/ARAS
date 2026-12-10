import { NextResponse, type NextRequest } from "next/server";
import { applyQuery } from "@/lib/list/query";
import { buildWorkbook, excelFileName } from "@/lib/excel";
import { resolve } from "@/server/api";

type P = { params: Promise<{ resource: string }> };

/** 현재 검색 조건의 전체 결과(페이지 무관)를 엑셀로 */
export async function GET(req: NextRequest, { params }: P) {
  const r = resolve(req, (await params).resource);
  if (r instanceof NextResponse) return r;
  const q = new URLSearchParams(req.nextUrl.searchParams);
  q.set("size", "0");
  const { rows } = applyQuery(await r.def.list(r.ctx), r.screen, q);
  const buf = buildWorkbook(r.screen.title, r.screen.columns, rows);
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="export.xlsx"; filename*=UTF-8''${encodeURIComponent(excelFileName(r.screen.title))}`,
    },
  });
}
