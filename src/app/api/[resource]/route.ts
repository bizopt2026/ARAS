import { NextResponse, type NextRequest } from "next/server";
import { applyQuery } from "@/lib/list/query";
import { canDelete, type ApprovalStatus } from "@/lib/workflow";
import { delegate, sanitize } from "@/server/resources";
import { db } from "@/lib/db";
import { err, resolve } from "@/server/api";
import { scopeWhere } from "@/server/guards";

type P = { params: Promise<{ resource: string }> };

export async function GET(req: NextRequest, { params }: P) {
  const r = resolve(req, (await params).resource);
  if (r instanceof NextResponse) return r;
  const rows = await r.def.list(r.ctx);
  return NextResponse.json(applyQuery(rows, r.screen, req.nextUrl.searchParams));
}

export async function POST(req: NextRequest, { params }: P) {
  const r = resolve(req, (await params).resource);
  if (r instanceof NextResponse) return r;
  if (r.screen.readOnly) return err("조회 전용 화면입니다.", 405);
  const body = (await req.json()) as Record<string, unknown>;
  let data = sanitize(r.def.model, body, r.def.readonlyFields);
  if (r.def.onCreate) data = r.def.onCreate(data, r.ctx);
  data = sanitize(r.def.model, data);
  try {
    const created = await delegate(r.def.model).create({ data });
    return NextResponse.json(created, { status: 201 });
  } catch {
    return err("필수 항목이 누락되었거나 값이 올바르지 않습니다.");
  }
}

export async function DELETE(req: NextRequest, { params }: P) {
  const r = resolve(req, (await params).resource);
  if (r instanceof NextResponse) return r;
  if (r.screen.readOnly || !r.screen.actions.includes("delete")) return err("삭제할 수 없는 화면입니다.", 405);
  const { ids } = (await req.json()) as { ids?: unknown };
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every((x) => Number.isInteger(x))) return err("삭제할 항목을 선택하세요.");
  let realIds = ids as number[];
  if (r.def.resolveId) realIds = (await Promise.all(realIds.map((id) => r.def.resolveId!(id, r.ctx)))).filter((x): x is number => x !== null);
  const model = delegate(r.def.model);
  const where = { id: { in: realIds }, ...scopeWhere(r.def, r.ctx) };
  if (r.def.approval) {
    const docs: { approvalStatus: ApprovalStatus | null }[] = await model.findMany({ where });
    if (docs.some((d) => !canDelete(d))) return err("승인된 문서는 삭제할 수 없습니다.", 409);
  }
  const targets: { id: number }[] = await model.findMany({ where, select: { id: true } });
  realIds = targets.map((t) => t.id);
  const res = await model.deleteMany({ where: { id: { in: realIds } } });
  await db.attachment.deleteMany({ where: { ownerType: r.def.model, ownerId: { in: realIds } } });
  return NextResponse.json({ deleted: res.count });
}
