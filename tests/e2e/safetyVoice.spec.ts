import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
import { listReady, login, columnValues } from "./helpers";

const FIX = path.join(__dirname, "..", "fixtures");
mkdirSync(FIX, { recursive: true });
const PNG = path.join(FIX, "voice.png");
writeFileSync(PNG, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));

async function openByTitle(page: Page, title: string) {
  await page.goto("/safety/W07S19");
  await listReady(page);
  await page.getByLabel("제목").fill(title);
  await page.getByRole("button", { name: "검색" }).click();
  await page.waitForLoadState("networkidle");
  await page.locator("table tbody tr").first().getByRole("button", { name: new RegExp(title) }).click();
  await page.waitForURL(/\/safety\/W07S19\/\d+$/);
}

async function act(page: Page, label: string) {
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: label }).click();
  await page.waitForURL(/\/safety\/W07S19(\?|$)/);
}

test("안전신문고: 비로그인 모바일 신고 → 신고 → 접수 → 조치중 → 조치완료 → 확인", async ({ browser }) => {
  const title = `E2E 신고 ${Date.now()}`;
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const m = await mobile.newPage();
  await m.goto("/sinmungo_m");
  await expect(m).toHaveURL(/\/sinmungo_m/);
  await expect(m.getByTestId("test-banner")).toBeVisible();
  await m.getByLabel("사업장").selectOption({ index: 1 });
  await m.getByLabel("제목").fill(title);
  await m.getByLabel("내용").fill("난간이 없습니다.");
  await m.getByLabel("사진").setInputFiles(PNG);
  await m.getByLabel("작업중지 필요").check();
  await m.getByRole("button", { name: "신고하기" }).click();
  await expect(m.getByText("신고가 접수되었습니다.")).toBeVisible();
  await mobile.close();

  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await login(page, "관리자");
  await page.goto("/safety/W07S19");
  await expect(page.getByText("※ 안전신문고 신고 URL : http://localhost:3000/sinmungo_m")).toBeVisible();
  await listReady(page);
  await page.getByLabel("제목").fill(title);
  await page.getByRole("button", { name: "검색" }).click();
  expect(await columnValues(page, "상태구분")).toEqual(["신고"]);
  expect(await columnValues(page, "조치상태")).toEqual([""]);
  await expect(page.locator("table tbody tr").first().locator(".badge", { hasText: "작업중지" })).toHaveClass(/bg-red-600/);

  await openByTitle(page, title);
  await act(page, "접수 처리");

  await page.goto("/api/auth/logout");
  await login(page, "PM");
  await openByTitle(page, title);
  await act(page, "조치중 처리");
  await openByTitle(page, title);
  await act(page, "조치완료 처리");

  await page.goto("/api/auth/logout");
  await login(page, "관리자");
  await openByTitle(page, title);
  await act(page, "확인 처리");
  await page.getByLabel("제목").fill(title);
  await page.getByRole("button", { name: "검색" }).click();
  expect(await columnValues(page, "상태구분")).toEqual(["접수"]);
  expect(await columnValues(page, "조치상태")).toEqual(["확인"]);
  await ctx.close();
});
