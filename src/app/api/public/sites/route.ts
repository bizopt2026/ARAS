import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/** 안전신문고(비로그인)용 사업장 목록: 신고에 필요한 최소 정보만 */
export async function GET() {
  const sites = await db.site.findMany({ include: { project: { select: { name: true } } }, orderBy: { id: "asc" } });
  return NextResponse.json(sites.map((s) => ({ id: s.id, label: `${s.project.name} / ${s.name}` })));
}
