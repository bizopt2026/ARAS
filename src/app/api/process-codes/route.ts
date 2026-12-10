import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const projectId = Number(req.nextUrl.searchParams.get("projectId"));
  if (!Number.isInteger(projectId) || projectId <= 0) return NextResponse.json([]);
  return NextResponse.json(await db.processCode.findMany({ where: { projectId }, orderBy: [{ sort: "asc" }, { id: "asc" }] }));
}

type Body = { projectId?: number; rows?: { id?: number; major?: string; minor?: string }[]; removed?: number[] };

/** 선택항목 저장: rows 는 추가/수정, removed 는 삭제할 id */
export async function PUT(req: NextRequest) {
  const { projectId, rows = [], removed = [] } = (await req.json()) as Body;
  if (!Number.isInteger(projectId)) return NextResponse.json({ error: "프로젝트를 선택하세요." }, { status: 400 });
  if (rows.some((r) => !r.major?.trim() || !r.minor?.trim())) return NextResponse.json({ error: "공정대분류와 공정중분류를 모두 입력하세요." }, { status: 400 });
  await db.$transaction(async (tx) => {
    if (removed.length) await tx.processCode.deleteMany({ where: { projectId, id: { in: removed.filter(Number.isInteger) } } });
    const max = (await tx.processCode.aggregate({ where: { projectId }, _max: { sort: true } }))._max.sort ?? 0;
    let sort = max;
    for (const r of rows) {
      const data = { major: r.major!.trim(), minor: r.minor!.trim() };
      if (r.id) await tx.processCode.updateMany({ where: { id: r.id, projectId }, data });
      else await tx.processCode.create({ data: { ...data, projectId: projectId!, sort: ++sort } });
    }
  });
  return NextResponse.json({ ok: true });
}
