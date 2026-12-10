import { test, expect } from "@playwright/test";
import path from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
import { listReady, login } from "./helpers";

const FIX = path.join(__dirname, "..", "fixtures");
mkdirSync(FIX, { recursive: true });
const PDF = path.join(FIX, "plan.pdf");
writeFileSync(PDF, "%PDF-1.4\n% plan\n");

test("수행계획서 게시판: 글쓰기 → 목록 최상단 No 1 → 상세에서 첨부 다운로드", async ({ page }) => {
  await login(page, "PM");
  await page.goto("/safety/W07S20");
  await expect(page.locator("table thead th").first()).toContainText("No");
  await page.getByRole("link", { name: "글쓰기" }).click();
  await page.waitForURL(/\/safety\/W07S20\/add$/);
  const title = `E2E 수행계획서 ${Date.now()}`;
  await page.getByLabel("프로젝트명").selectOption({ index: 3 });
  await page.getByLabel("제목").fill(title);
  await page.getByLabel("내용").fill("E2E 본문입니다.");
  await page.getByLabel("첨부파일").setInputFiles(PDF);
  await page.getByRole("button", { name: "저장" }).click();
  await page.waitForURL(/\/safety\/W07S20(\?|$)/);

  const top = page.locator("table tbody tr").first();
  await expect(top.locator("td").first()).toHaveText("1");
  await expect(top).toContainText(title);
  await expect(top).toContainText("김테스트");

  await top.getByRole("button", { name: title }).click();
  await page.waitForURL(/\/safety\/W07S20\/\d+$/);
  await expect(page.getByLabel("제목")).toHaveValue(title);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /plan\.pdf/ }).click()]);
  expect(download.suggestedFilename()).toBe("plan.pdf");
});

test("일반 게시판은 프로젝트 컬럼이 없고, 질문 게시판 답변은 관리자만", async ({ page }) => {
  await login(page, "관리자");
  await page.goto("/board/W09S01");
  const headers = await page.locator("table thead th").allInnerTexts();
  expect(headers.join("|")).not.toContain("프로젝트명");

  await page.goto("/board/W09S03");
  await listReady(page);
  await page.getByLabel("등록일 시작").fill("");
  await page.getByLabel("등록일 종료").fill("");
  await page.getByRole("button", { name: "검색" }).click();
  await page.waitForLoadState("networkidle");
  await page.locator("table tbody tr").first().getByRole("button").first().click();
  await page.waitForURL(/\/board\/W09S03\/\d+$/);
  const answer = `E2E 답변 ${Date.now()}`;
  await page.getByLabel("답변", { exact: true }).fill(answer);
  await page.getByRole("button", { name: "답변 저장" }).click();
  await expect(page.getByText("답변이 저장되었습니다.")).toBeVisible();
  const url = page.url();

  await page.goto("/api/auth/logout");
  await login(page, "파트너사");
  await page.goto(url);
  await expect(page.getByTestId("answer")).toHaveText(answer);
  await expect(page.getByRole("button", { name: "답변 저장" })).toHaveCount(0);
  const r = await page.request.post(url.replace(/.*\/board\/W09S03\/(\d+)$/, "/api/boardPost/$1/answer?screen=W09S03"), { data: { answer: "x" } });
  expect(r.status()).toBe(403);
});
