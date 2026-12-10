import { NextResponse } from "next/server";
import { lookups } from "@/server/lookups";

/** 등록 폼의 프로젝트·사업장·파트너사 선택 목록 */
export async function GET() {
  const L = await lookups();
  return NextResponse.json({
    projects: L.projects.map((p) => ({ id: p.id, code: p.code, name: p.name, isQualityTarget: p.isQualityTarget, ...L.proj(p.id) })),
    sites: L.sites.map((s) => ({ id: s.id, projectId: s.projectId, name: s.name, address: s.address })),
    partners: L.partners.map((p) => ({ id: p.id, name: p.name, bizNo: p.bizNo })),
  });
}
