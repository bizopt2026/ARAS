import { NextResponse, type NextRequest } from "next/server";
import { delegate } from "@/server/resources";
import { err, resolve } from "@/server/api";
import { lockReason } from "@/server/guards";

type P = { params: Promise<{ resource: string }> };

/** 일괄 변경. 현재는 일일안전활동보고 '작업없음으로 변경'만 허용한다. */
export async function POST(req: NextRequest, { params }: P) {
  const { resource } = await params;
  const r = resolve(req, resource);
  if (r instanceof NextResponse) return r;
  if (!r.screen.actions.includes("setNoWork")) return err("지원하지 않는 기능입니다.", 405);
  const { ids } = (await req.json()) as { ids?: unknown };
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every((x) => Number.isInteger(x))) return err("변경할 항목을 선택하세요.");
  const model = delegate(r.def.model);
  const docs: Record<string, unknown>[] = await model.findMany({ where: { id: { in: ids } } });
  const locked = docs.map((d) => lockReason(r.def.model, d)).filter(Boolean);
  if (locked.length) return err(`승인 요청 중이거나 승인된 보고는 변경할 수 없습니다. (${locked.length}건)`, 409);
  const res = await model.updateMany({ where: { id: { in: ids } }, data: { hasWork: "작업없음" } });
  return NextResponse.json({ updated: res.count });
}
