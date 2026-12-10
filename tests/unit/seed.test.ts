import { describe, it, expect, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { CODES } from "../../src/config/codes";

const db = new PrismaClient();
afterAll(() => db.$disconnect());

// 원본 사이트 인명 목록. 원본에서 본 이름을 한 줄에 하나씩 넣는다(코드에는 넣지 않는다).
const forbidden = readFileSync("tests/fixtures/forbidden-names.txt", "utf8")
  .split("\n")
  .map((s) => s.trim())
  .filter((s) => s && !s.startsWith("#"));

describe("seed", () => {
  it("프로젝트 ≥ 30, 사업장 ≥ 60", async () => {
    expect(await db.project.count()).toBeGreaterThanOrEqual(30);
    expect(await db.site.count()).toBeGreaterThanOrEqual(60);
  });

  it("각 문서 테이블 ≥ 20건", async () => {
    const counts = {
      workTask: await db.workTask.count(),
      ocrData: await db.ocrData.count(),
      riskAssessment: await db.riskAssessment.count(),
      riskMeeting: await db.riskMeeting.count(),
      dailySafetyReport: await db.dailySafetyReport.count(),
      safetyEducation: await db.safetyEducation.count(),
      workPermit: await db.workPermit.count(),
      boardPost: await db.boardPost.count(),
      workSupportCheck: await db.workSupportCheck.count(),
      safetyVoice: await db.safetyVoice.count(),
      qualitySubject: await db.qualitySubject.count(),
      qualityEvaluation: await db.qualityEvaluation.count(),
    };
    for (const [k, n] of Object.entries(counts)) expect(n, k).toBeGreaterThanOrEqual(20);
  });

  it("모든 프로젝트명은 '테스트'로 시작", async () => {
    const names = (await db.project.findMany({ select: { name: true } })).map((p) => p.name);
    expect(names.every((n) => n.startsWith("테스트"))).toBe(true);
  });

  it("사용자 이름이 원본 인명 목록과 겹치지 않음", async () => {
    const users = (await db.user.findMany({ select: { name: true } })).map((u) => u.name);
    expect(users.length).toBeGreaterThan(0);
    expect(users.filter((n) => forbidden.includes(n))).toEqual([]);
  });

  it("실제 회사명(KT)이 코드값·프로젝트명·BM에 없음", async () => {
    const codeValues = Object.values(CODES).flat().map(String);
    const projects = await db.project.findMany({ select: { name: true, bm: true } });
    const texts = [...codeValues, ...projects.flatMap((p) => [p.name, p.bm ?? ""])];
    expect(texts.filter((t) => /KT/i.test(t))).toEqual([]);
  });

  it("재실행해도 같은 결과(결정적 시드)", async () => {
    const first = await db.project.findFirst({ orderBy: { id: "asc" } });
    expect(first?.code).toBe("TP-2026-001");
  });
});
