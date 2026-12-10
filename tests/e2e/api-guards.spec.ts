import { test, expect, type APIRequestContext } from "@playwright/test";

const BASE = "http://localhost:3000";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

async function as(playwright: { request: { newContext(o: object): Promise<APIRequestContext> } }, role: string): Promise<APIRequestContext> {
  return playwright.request.newContext({ baseURL: BASE, extraHTTPHeaders: { cookie: `aras_test_role=${role}` } });
}

test("승인된 문서: 첨부 추가·삭제, 작업없음 일괄 변경 모두 409", async ({ playwright }) => {
  const partner = await as(playwright, "PARTNER");
  const pm = await as(playwright, "PM");
  // 임시저장 문서 + 첨부 → 승인 요청 → PM 승인
  const doc = await (
    await partner.post("/api/riskAssessment?screen=W07S05", { data: { projectId: 6, partnerId: 1, round: 9, writeStatus: "임시저장" } })
  ).json();
  const up = await partner.post("/api/files", { multipart: { ownerType: "riskAssessment", ownerId: String(doc.id), field: "file", files: { name: "a.png", mimeType: "image/png", buffer: PNG } } });
  expect(up.status()).toBe(201);
  expect((await partner.post(`/api/riskAssessment/${doc.id}/transition?screen=W07S05`, { data: { to: "요청" } })).status()).toBe(200);
  expect((await pm.post(`/api/riskAssessment/${doc.id}/transition?screen=W07S05`, { data: { to: "승인" } })).status()).toBe(200);

  const files = await (await partner.get(`/api/files?ownerType=riskAssessment&ownerId=${doc.id}`)).json();
  expect((await partner.delete(`/api/files/${files[0].id}`)).status()).toBe(409);
  const add = await partner.post("/api/files", { multipart: { ownerType: "riskAssessment", ownerId: String(doc.id), field: "file", files: { name: "b.png", mimeType: "image/png", buffer: PNG } } });
  expect(add.status()).toBe(409);
  expect((await partner.post("/api/files", { multipart: { ownerType: "riskAssessment", ownerId: "999999", field: "file", files: { name: "c.png", mimeType: "image/png", buffer: PNG } } })).status()).toBe(404);

  const daily = await (await pm.get("/api/dailySafetyReport?screen=W07S08&size=0")).json();
  const approved = daily.rows.find((r: { approvalStatus: string }) => r.approvalStatus === "승인");
  const bulk = await pm.post("/api/dailySafetyReport/bulk?screen=W07S08", { data: { ids: [approved.id] } });
  expect(bulk.status()).toBe(409);
});

test("필수값·첨부가 빠진 임시저장 문서는 승인 요청 불가(서버)", async ({ playwright }) => {
  const partner = await as(playwright, "PARTNER");
  const doc = await (await partner.post("/api/riskAssessment?screen=W07S05", { data: { projectId: 6, partnerId: 1, round: 8, writeStatus: "임시저장" } })).json();
  const r = await partner.post(`/api/riskAssessment/${doc.id}/transition?screen=W07S05`, { data: { to: "요청" } });
  expect(r.status()).toBe(409);
  expect((await r.json()).error).toContain("위험성평가표");
});

test("화면 범위 밖 레코드는 수정·삭제 불가 (게시판·평가 종류)", async ({ playwright }) => {
  const admin = await as(playwright, "ADMIN");
  const notice = await (await admin.post("/api/boardPost?screen=W09S01", { data: { title: "범위 테스트", content: "x" } })).json();
  expect((await admin.patch(`/api/boardPost/${notice.id}?screen=W09S03`, { data: { title: "변조" } })).status()).toBe(404);
  const del = await admin.delete("/api/boardPost?screen=W09S03", { data: { ids: [notice.id] } });
  expect((await del.json()).deleted ?? 0).toBe(0);
  const still = await admin.get(`/api/boardPost/${notice.id}?screen=W09S01`);
  expect((await still.json()).title).toBe("범위 테스트");

  const regular = (await (await admin.get("/api/riskAssessment?screen=W07S06&size=0")).json()).rows[0];
  expect((await admin.patch(`/api/riskAssessment/${regular.id}?screen=W07S05`, { data: { round: 99 } })).status()).toBe(404);
});

test("상태 필드는 PATCH로 못 바꾸고, 제출된 품질평가는 수정 불가", async ({ playwright }) => {
  const admin = await as(playwright, "ADMIN");
  const wsc = (await (await admin.get("/api/workSupportCheck?screen=W07S09&size=0")).json()).rows.find((r: { confirmStatus: string }) => r.confirmStatus === "미확인");
  await admin.patch(`/api/workSupportCheck/${wsc.id}?screen=W07S09`, { data: { confirmStatus: "확인", confirmDate: "2026-01-01" } });
  const after = await (await admin.get(`/api/workSupportCheck/${wsc.id}?screen=W07S09`)).json();
  expect(after.confirmStatus).toBe("미확인");

  const q = (await (await admin.get("/api/qualityEvaluation?screen=W05S10&size=0")).json()).rows.find((r: { status: string }) => r.status === "확인자검수");
  expect((await admin.patch(`/api/qualityEvaluation/${q.id}?screen=W05S10`, { data: { field: "변조" } })).status()).toBe(409);
});
