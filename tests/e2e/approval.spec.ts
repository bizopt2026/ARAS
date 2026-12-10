import { test, expect } from "@playwright/test";
import path from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
import { listReady, login, columnValues } from "./helpers";

const FIX = path.join(__dirname, "..", "fixtures");
mkdirSync(FIX, { recursive: true });
const PNG = path.join(FIX, "photo.png");
// 1x1 png
writeFileSync(PNG, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
const PDF = path.join(FIX, "attendees.pdf");
writeFileSync(PDF, "%PDF-1.4\n% test\n");

test("일일안전활동보고: 안내문, 작업없음으로 변경", async ({ page }) => {
  await login(page, "PM");
  await page.goto("/safety/W07S08");
  await expect(page.getByText('명일 작업이 없는 경우 매일 17시마다 필히 "작업없음" 으로 체크하고, PM 승인하시기 바랍니다.')).toBeVisible();
  await expect(page.getByTestId("list-count")).not.toHaveText("(0)");
  const rows = page.locator("table tbody tr");
  await rows.first().getByRole("checkbox").check();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "작업없음으로 변경" }).click();
  await page.waitForLoadState("networkidle");
  const firstWork = (await columnValues(page, "작업유무"))[0];
  expect(firstWork).toBe("작업없음");
});

test("안전보건교육일지 등록: 교육시간 분 계산, 특별안전교육 세부작업, 필수값, 사진 첨부", async ({ page }) => {
  await login(page, "파트너사");
  await page.goto("/safety/W07S16/add");
  await page.getByLabel("교육시간 시작").fill("09:00");
  await page.getByLabel("교육시간 종료").fill("10:30");
  await expect(page.getByTestId("edu-minutes")).toHaveText("(90 분)");

  const special = page.getByLabel("특별교육 세부 작업");
  await expect(special).toBeDisabled();
  await page.getByLabel("특별안전교육(일용직2h 일용직제외16h)").check();
  await expect(special).toBeEnabled();
  await special.selectOption("밀폐공간 작업");

  await page.getByRole("button", { name: "작성완료" }).click();
  await expect(page.getByTestId("form-errors")).toContainText("프로젝트명을(를) 입력하세요.");
  await expect(page.getByTestId("form-errors")).toContainText("교육사진을(를) 1개 이상 첨부하세요.");

  await page.getByLabel("프로젝트명").selectOption({ index: 6 });
  await page.getByLabel("사업장명").selectOption({ index: 1 });
  await page.getByLabel("파트너사명").selectOption({ index: 1 });
  await page.getByLabel("교육자").fill("테스트 교육자");
  await page.getByLabel("교육대상").fill("10");
  await page.getByLabel("교육참석자").fill("9");
  await page.getByLabel("추가교육내용").fill("E2E 추가교육");
  await page.getByLabel("교육사진").setInputFiles(PNG);
  await page.getByLabel("참석자명단").setInputFiles(PDF);
  await page.getByRole("button", { name: "작성완료" }).click();
  await page.waitForURL(/\/safety\/W07S16(\?|$)/);
});

test("승인 워크플로: PM 승인 후 재요청·삭제 불가 (화면·API)", async ({ page }) => {
  await login(page, "PM");
  await page.goto("/safety/W07S18");
  await listReady(page);
  await page.getByLabel("작업일자 시작").fill("");
  await page.getByLabel("작업일자 종료").fill("");
  await page.getByLabel("승인상태").selectOption("요청");
  await page.getByRole("button", { name: "검색" }).click();
  await page.waitForLoadState("networkidle");
  await page.locator("table tbody tr").first().getByRole("button").first().click();
  await page.waitForURL(/\/safety\/W07S18\/\d+$/);
  const id = Number(page.url().split("/").pop());
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "승인", exact: true }).click();
  await page.waitForURL(/\/safety\/W07S18(\?|$)/);

  await page.goto(`/safety/W07S18/${id}`);
  await expect(page.getByTestId("status-line")).toContainText("승인상태: 승인");
  await expect(page.getByRole("button", { name: /요청/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "삭제" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "작성완료" })).toHaveCount(0);

  const t = await page.request.post(`/api/workPermit/${id}/transition?screen=W07S18`, { data: { to: "요청" } });
  expect(t.status()).toBe(409);
  const d = await page.request.delete(`/api/workPermit?screen=W07S18`, { data: { ids: [id] } });
  expect(d.status()).toBe(409);
  const p = await page.request.patch(`/api/workPermit/${id}?screen=W07S18`, { data: { place: "변경" } });
  expect(p.status()).toBe(409);
});

test("작업허가서: 작업내용 7종 필터", async ({ page }) => {
  await login(page);
  await page.goto("/safety/W07S18");
  const opts = await page.getByLabel("작업내용").locator("option").allInnerTexts();
  expect(opts).toEqual(["전체", "가설구조물작업", "고소작업(렌탈)", "고소작업(스카이)", "밀폐공간작업", "전기취급작업", "중량물취급작업", "화기작업"]);
});
