import { describe, it, expect, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { rate, getTodo } from "@/lib/dashboard";
import { fmtDate, addDays } from "@/lib/format";

const db = new PrismaClient();
afterAll(() => db.$disconnect());
const today = new Date();
const T = fmtDate(today);
const TM = fmtDate(addDays(today, 1));

describe("rate", () => {
  it("0으로 나누면 0, 반올림 정수", () => {
    expect(rate(0, 0)).toBe(0);
    expect(rate(1, 3)).toBe(33);
    expect(rate(2, 3)).toBe(67);
    expect(rate(3, 3)).toBe(100);
    expect(Number.isNaN(rate(0, 0))).toBe(false);
  });
  it("범위를 벗어나지 않음", () => {
    expect(rate(5, 3)).toBe(100);
    expect(rate(-1, 3)).toBe(0);
  });
});

describe("getTodo (관리자: 전체 프로젝트)", () => {
  it("오늘 작업 사업장 = 오늘 일일안전보고 대상 사업장 수, 완료 = 작성완료", async () => {
    const reports = await db.dailySafetyReport.findMany({ where: { workDate: T } });
    const t = await getTodo("홍길동", today);
    expect(t.today.total).toBe(new Set(reports.map((r) => r.siteId)).size);
    expect(t.today.done).toBe(reports.filter((r) => r.writeStatus === "작성완료").length);
    expect(t.today.total).toBeGreaterThan(0);
    expect(t.today.rate).toBe(rate(t.today.done, t.today.total));
  });

  it("내일 사업장 작업있음/작업없음 = 내일 보고의 작업유무 집계", async () => {
    const reports = await db.dailySafetyReport.findMany({ where: { workDate: TM } });
    const t = await getTodo("홍길동", today);
    expect(t.tomorrow.work).toBe(reports.filter((r) => r.hasWork === "작업있음").length);
    expect(t.tomorrow.noWork).toBe(reports.filter((r) => r.hasWork === "작업없음").length);
    expect(t.tomorrow.noWork).toBeGreaterThan(0);
  });

  it("신규 프로젝트: 사업장 미배치, 고위험 미선정, 최초 위험성평가 완료/미완료", async () => {
    const active = await db.project.findMany({ where: { status: { in: ["수주 전", "수주/수행"] } }, include: { sites: true } });
    const firsts = await db.riskAssessment.findMany({ where: { type: "FIRST", writeStatus: "작성완료" } });
    const targets = active.filter((p) => p.isRiskTarget === "Y" && p.status !== "수주 전");
    const t = await getTodo("홍길동", today);
    expect(t.newProject.unassigned).toBe(active.filter((p) => p.sites.length === 0).length);
    expect(t.newProject.highRiskUnselected).toBe(active.filter((p) => p.highRisk === null).length);
    expect(t.newProject.firstRisk.total).toBe(targets.length);
    expect(t.newProject.firstRisk.done).toBe(targets.filter((p) => firsts.some((f) => f.projectId === p.id)).length);
    expect(t.newProject.unassigned).toBeGreaterThan(0);
  });
});

describe("getTodo (PM: MY 프로젝트만)", () => {
  it("PM은 자기 프로젝트만 집계", async () => {
    const pm = await db.user.findFirstOrThrow({ where: { name: "김테스트" } });
    const mine = await db.project.count({ where: { pmId: pm.id } });
    const t = await getTodo("김테스트", today);
    expect(t.projects.length).toBe(mine);
    const all = await getTodo("홍길동", today);
    expect(all.projects.length).toBe(await db.project.count());
  });

  it("대상이 없는 사용자는 모든 달성율 0 (NaN 아님)", async () => {
    const t = await getTodo("없는사람", today);
    expect(t.projects.length).toBe(0);
    for (const v of [t.today.rate, t.newProject.firstRisk.rate, t.my.quality.rate, t.my.riskMeeting.rate, t.my.regularRisk.rate]) expect(v).toBe(0);
  });
});
