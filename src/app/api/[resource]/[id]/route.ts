import { NextResponse, type NextRequest } from "next/server";
import { canEdit, canTransition, type ApprovalStatus } from "@/lib/workflow";
import { delegate, sanitize } from "@/server/resources";
import { err, resolve } from "@/server/api";

type P = { params: Promise<{ resource: string; id: string }> };

export async function GET(req: NextRequest, { params }: P) {
  const { resource, id } = await params;
  const r = resolve(req, resource);
  if (r instanceof NextResponse) return r;
  const row = (await r.def.list(r.ctx)).find((x) => x.id === Number(id));
  if (!row) return err("자료를 찾을 수 없습니다.", 404);
  return NextResponse.json(row);
}

export async function PATCH(req: NextRequest, { params }: P) {
  const { resource, id } = await params;
  const r = resolve(req, resource);
  if (r instanceof NextResponse) return r;
  if (r.screen.readOnly) return err("조회 전용 화면입니다.", 405);
  let realId: number | null = Number(id);
  if (r.def.resolveId) realId = await r.def.resolveId(realId, r.ctx);
  if (!realId) return err("자료를 찾을 수 없습니다.", 404);
  const model = delegate(r.def.model);
  const current = await model.findUnique({ where: { id: realId } });
  if (!current) return err("자료를 찾을 수 없습니다.", 404);
  if (r.def.approval && !canEdit({ approvalStatus: current.approvalStatus as ApprovalStatus | null }))
    return err(`${current.approvalStatus} 상태의 문서는 수정할 수 없습니다.`, 409);
  const data = sanitize(r.def.model, (await req.json()) as Record<string, unknown>, r.def.readonlyFields);
  if (r.def.approval && data.writeStatus === "작성완료" && canTransition(current.approvalStatus, "요청", r.ctx.role)) data.approvalStatus = "요청";
  if (resource === "dailySafetyReport" && data.writeStatus) data.written = data.writeStatus === "작성완료" ? "Y" : "N";
  const updated = await model.update({ where: { id: realId }, data });
  return NextResponse.json(updated);
}
