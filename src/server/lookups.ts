import { db } from "@/lib/db";

/** 목록 행을 평탄화할 때 쓰는 공통 조회 테이블 */
export async function lookups() {
  const [orgs, users, partners, projects, sites] = await Promise.all([
    db.org.findMany(),
    db.user.findMany(),
    db.partner.findMany(),
    db.project.findMany(),
    db.site.findMany(),
  ]);
  const orgById = new Map(orgs.map((o) => [o.id, o]));
  const userById = new Map(users.map((u) => [u.id, u]));
  const partnerById = new Map(partners.map((p) => [p.id, p]));
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const siteById = new Map(sites.map((s) => [s.id, s]));
  const siteCount = new Map<number, number>();
  for (const s of sites) siteCount.set(s.projectId, (siteCount.get(s.projectId) ?? 0) + 1);

  /** 프로젝트 공통 컬럼 */
  const proj = (projectId: number | null | undefined) => {
    const p = projectId ? projectById.get(projectId) : undefined;
    if (!p) return { hq: "", projectCode: "", projectName: "", bm: "", area: "", dept: "", pmName: "" };
    return {
      hq: orgById.get(p.orgId)?.name ?? "",
      projectCode: p.code,
      projectName: p.name,
      bm: p.bm,
      area: p.area,
      dept: p.dept,
      pmName: userById.get(p.pmId)?.name ?? "",
      startDate: p.startDate,
      endDate: p.endDate,
      amount: p.amount,
      highRisk: p.highRisk ?? "",
    };
  };
  return { orgs, users, partners, projects, sites, orgById, userById, partnerById, projectById, siteById, siteCount, proj };
}

export type Lookups = Awaited<ReturnType<typeof lookups>>;
