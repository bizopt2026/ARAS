import { NextResponse, type NextRequest } from "next/server";
import { canTransition, nextQualityStatus, qualityActors, nextVoiceSteps, type ApprovalStatus, type QualityStatus } from "@/lib/workflow";
import { delegate } from "@/server/resources";
import { err, resolve } from "@/server/api";
import { scopeWhere } from "@/server/guards";
import { missingFor } from "@/server/required";
import { fmtDateTime } from "@/lib/format";
import { db } from "@/lib/db";

type P = { params: Promise<{ resource: string; id: string }> };

/** 상태 전이 전용 API: { to } */
export async function POST(req: NextRequest, { params }: P) {
  const { resource, id } = await params;
  const r = resolve(req, resource);
  if (r instanceof NextResponse) return r;
  const { to } = (await req.json()) as { to?: string };
  const model = delegate(r.def.model);
  const realId = r.def.resolveId ? await r.def.resolveId(Number(id), r.ctx) : Number(id);
  const doc = realId ? await model.findFirst({ where: { id: realId, ...scopeWhere(r.def, r.ctx) } }) : null;
  if (!doc) return err("자료를 찾을 수 없습니다.", 404);
  const now = fmtDateTime(new Date());

  if (r.def.approval) {
    const from = (doc.approvalStatus ?? null) as ApprovalStatus | null;
    if (!to || !canTransition(from, to as ApprovalStatus, r.ctx.role)) return err(`${from ?? "미요청"} → ${to} 로 바꿀 수 없습니다.`, 409);
    if (to === "요청") {
      const missing = await missingFor(r.screen, doc, r.def.model, doc.id);
      if (missing) return err(missing, 409);
    }
    const data: Record<string, unknown> = { approvalStatus: to };
    if (to === "요청") data.writeStatus = "작성완료";
    if (resource === "dailySafetyReport" && to === "요청") data.written = "Y";
    return NextResponse.json(await model.update({ where: { id: doc.id }, data }));
  }

  if (resource === "qualityEvaluation") {
    const next = nextQualityStatus(doc.status as QualityStatus);
    if (!next || next !== to) return err(`${doc.status} → ${to} 로 바꿀 수 없습니다. (다음 단계: ${next ?? "없음"})`, 409);
    if (!qualityActors(next).includes(r.ctx.role)) return err(`'${next}' 처리 권한이 없습니다.`, 403);
    const data: Record<string, unknown> = { status: to };
    if (to === "수검자검수") data.inspecteeConfirmedAt = now;
    if (to === "확인자검수") data.confirmerConfirmedAt = now;
    return NextResponse.json(await model.update({ where: { id: doc.id }, data }));
  }

  if (resource === "safetyVoice") {
    if (!to || !nextVoiceSteps(doc, r.ctx.role).includes(to)) return err(`현재 상태에서 '${to}' 처리를 할 수 없습니다.`, 409);
    const data: Record<string, unknown> = to === "접수" ? { state: "접수" } : { actionStatus: to };
    if (to === "접수" && !doc.pmName && doc.projectId) {
      const p = await db.project.findUnique({ where: { id: doc.projectId }, include: { pm: true } });
      data.pmName = p?.pm.name ?? "";
    }
    return NextResponse.json(await model.update({ where: { id: doc.id }, data }));
  }

  if (resource === "workSupportCheck" && to === "확인") {
    if (doc.status !== "점검완료" || doc.confirmStatus === "확인") return err("점검완료 상태에서만 확인할 수 있습니다.", 409);
    return NextResponse.json(await model.update({ where: { id: doc.id }, data: { confirmStatus: "확인", confirmDate: now.slice(0, 10) } }));
  }

  return err("상태 전이를 지원하지 않는 화면입니다.", 405);
}
