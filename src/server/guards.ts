import { canEdit, type ApprovalStatus } from "@/lib/workflow";
import { RESOURCES, delegate, type Ctx, type ResourceDef } from "./resources";

/** 화면 범위 조건(게시판 코드, 평가 종류 등) */
export function scopeWhere(def: ResourceDef, ctx: Ctx): Record<string, unknown> {
  return def.scope ? def.scope(ctx) : {};
}

/** 문서가 잠겨 있으면 이유, 아니면 null */
export function lockReason(model: string, doc: Record<string, unknown>): string | null {
  const approval = Object.values(RESOURCES).some((r) => r.model === model && r.approval);
  if (approval && !canEdit({ approvalStatus: (doc.approvalStatus as ApprovalStatus | null) ?? null }))
    return `${doc.approvalStatus} 상태의 문서는 수정할 수 없습니다.`;
  if (model === "qualityEvaluation" && doc.status !== "임시저장") return `${doc.status} 상태의 품질평가는 수정할 수 없습니다.`;
  return null;
}

/** 첨부 대상 문서를 찾아 잠금 여부를 확인한다. */
export async function ownerCheck(model: string, ownerId: number): Promise<{ status: number; error: string } | null> {
  const doc = await delegate(model).findUnique({ where: { id: ownerId } });
  if (!doc) return { status: 404, error: "첨부 대상 문서를 찾을 수 없습니다." };
  const reason = lockReason(model, doc);
  return reason ? { status: 409, error: reason } : null;
}
