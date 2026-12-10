import { db } from "./db";
import { addDays, fmtDate } from "./format";

/** 달성율(0~100 정수). 대상이 0건이면 0. */
export function rate(done: number, total: number): number {
  if (!Number.isFinite(done) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}

export type Progress = { done: number; total: number; rate: number };
const progress = (done: number, total: number): Progress => ({ done, total, rate: rate(done, total) });

export type ProjectStatusRow = {
  id: number;
  status: string;
  code: string;
  name: string;
  pmName: string;
  amount: number;
  siteCount: number;
  pimsRate: number;
  highRisk: string;
  riskFirst: string;
  riskMoment: number;
  riskRegular: number;
  dailyToday: string;
  quality: string;
  endDate: string;
};

export type TodoSummary = {
  userName: string;
  today: Progress;
  tomorrow: { work: number; noWork: number };
  pending: number;
  newProject: { unassigned: number; highRiskUnselected: number; firstRisk: Progress };
  my: { quality: Progress; riskMeeting: Progress; regularRisk: Progress };
  projects: ProjectStatusRow[];
};

const ACTIVE = ["수주 전", "수주/수행"];

/**
 * 사용자 To-Do 집계.
 * - PM: 본인이 PM인 프로젝트, 파트너사: 소속 파트너사가 보고한 프로젝트, 관리자·안전보건실: 전체.
 * - 이름이 없는 사용자는 대상 0건.
 */
export async function getTodo(userName: string, today: Date): Promise<TodoSummary> {
  const T = fmtDate(today);
  const TM = fmtDate(addDays(today, 1));
  const monthStart = T.slice(0, 8) + "01";

  const user = await db.user.findFirst({ where: { name: userName } });
  const [allProjects, users, sites, reports, risks, meetings, quals, edus, permits] = await Promise.all([
    db.project.findMany({ orderBy: { code: "asc" } }),
    db.user.findMany(),
    db.site.findMany(),
    db.dailySafetyReport.findMany(),
    db.riskAssessment.findMany(),
    db.riskMeeting.findMany(),
    db.qualityEvaluation.findMany(),
    db.safetyEducation.findMany({ where: { approvalStatus: "요청" } }),
    db.workPermit.findMany({ where: { approvalStatus: "요청" } }),
  ]);

  let projects = allProjects;
  if (!user) projects = [];
  else if (user.role === "PM") projects = allProjects.filter((p) => p.pmId === user.id);
  else if (user.role === "PARTNER") {
    const ids = new Set(reports.filter((r) => r.partnerId === user.partnerId).map((r) => r.projectId));
    projects = allProjects.filter((p) => ids.has(p.id));
  }
  const ids = new Set(projects.map((p) => p.id));
  const mine = <T extends { projectId: number }>(rows: T[]) => rows.filter((r) => ids.has(r.projectId));

  const myReports = mine(reports);
  const todayReports = myReports.filter((r) => r.workDate === T);
  const tomorrowReports = myReports.filter((r) => r.workDate === TM);
  const myRisks = mine(risks);
  const firstDone = new Set(myRisks.filter((r) => r.type === "FIRST" && r.writeStatus === "작성완료").map((r) => r.projectId));

  const active = projects.filter((p) => ACTIVE.includes(p.status));
  const siteCount = new Map<number, number>();
  for (const s of sites) siteCount.set(s.projectId, (siteCount.get(s.projectId) ?? 0) + 1);
  const firstTargets = active.filter((p) => p.isRiskTarget === "Y" && p.status !== "수주 전");

  const running = projects.filter((p) => p.status === "수주/수행");
  const qualityTargets = running.filter((p) => p.isQualityTarget === "Y");
  const qualityDone = new Set(mine(quals).filter((q) => q.status === "확인자검수").map((q) => q.projectId));
  const riskTargets = running.filter((p) => p.isRiskTarget === "Y");
  const meetingDone = new Set(mine(meetings).filter((m) => m.writeStatus === "작성완료" && m.writtenAt >= monthStart).map((m) => m.projectId));
  const regularDone = new Set(myRisks.filter((r) => r.type === "REGULAR" && r.approvalStatus === "승인").map((r) => r.projectId));

  const pending =
    myReports.filter((r) => r.approvalStatus === "요청").length +
    myRisks.filter((r) => r.approvalStatus === "요청").length +
    mine(edus).length +
    mine(permits).length;

  const userById = new Map(users.map((u) => [u.id, u]));
  const rows: ProjectStatusRow[] = projects.map((p) => {
    const pr = todayReports.filter((r) => r.projectId === p.id);
    const q = quals.filter((x) => x.projectId === p.id).at(-1);
    return {
      id: p.id,
      status: p.status,
      code: p.code,
      name: p.name,
      pmName: userById.get(p.pmId)?.name ?? "",
      amount: p.amount,
      siteCount: siteCount.get(p.id) ?? 0,
      pimsRate: p.pimsRate,
      highRisk: p.highRisk === "Y" ? "고위험" : p.highRisk === "N" ? "-" : "미선정",
      riskFirst: p.isRiskTarget !== "Y" ? "대상아님" : firstDone.has(p.id) ? "완료" : "미완료",
      riskMoment: myRisks.filter((r) => r.projectId === p.id && r.type === "MOMENT").length,
      riskRegular: myRisks.filter((r) => r.projectId === p.id && r.type === "REGULAR").length,
      dailyToday: pr.length ? `${pr.filter((r) => r.writeStatus === "작성완료").length}/${pr.length}` : "-",
      quality: p.isQualityTarget !== "Y" ? "대상아님" : q?.status ?? "미시행",
      endDate: p.endDate,
    };
  });

  return {
    userName,
    today: progress(todayReports.filter((r) => r.writeStatus === "작성완료").length, new Set(todayReports.map((r) => r.siteId)).size),
    tomorrow: { work: tomorrowReports.filter((r) => r.hasWork === "작업있음").length, noWork: tomorrowReports.filter((r) => r.hasWork === "작업없음").length },
    pending,
    newProject: {
      unassigned: active.filter((p) => !siteCount.get(p.id)).length,
      highRiskUnselected: active.filter((p) => p.highRisk === null).length,
      firstRisk: progress(firstTargets.filter((p) => firstDone.has(p.id)).length, firstTargets.length),
    },
    my: {
      quality: progress(qualityTargets.filter((p) => qualityDone.has(p.id)).length, qualityTargets.length),
      riskMeeting: progress(riskTargets.filter((p) => meetingDone.has(p.id)).length, riskTargets.length),
      regularRisk: progress(riskTargets.filter((p) => regularDone.has(p.id)).length, riskTargets.length),
    },
    projects: rows,
  };
}
