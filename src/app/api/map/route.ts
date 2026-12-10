import { NextResponse } from "next/server";
import { lookups } from "@/server/lookups";

/** 지도 마커용 사업장 목록 */
export async function GET() {
  const L = await lookups();
  return NextResponse.json(
    L.sites.map((s) => {
      const p = L.proj(s.projectId);
      return { id: s.id, name: s.name, address: s.address, lat: s.lat, lng: s.lng, status: s.status, bm: p.bm, hq: p.hq, projectName: p.projectName, pmName: p.pmName };
    }),
  );
}
