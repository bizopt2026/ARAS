import { test, expect } from "@playwright/test";
import { listReady, login } from "./helpers";

const COLS = ["고위험", "프로젝트코드", "프로젝트명", "본부", "수행팀", "BM", "사업영역", "착공일", "준공일", "수주(예상)금액", "수행PM", "점검자1", "점검자2", "점검일자", "확인일자", "상태", "확인상태"];

test("현장지원점검: 컬럼, 고위험 빨간 뱃지, 등록 시 프로젝트 정보 자동 채움", async ({ page }) => {
  await login(page);
  await page.goto("/safety/W07S09");
  await listReady(page);
  await page.getByLabel("점검일자 시작").fill("");
  await page.getByLabel("점검일자 종료").fill("");
  await page.getByRole("button", { name: "검색" }).click();
  await page.waitForLoadState("networkidle");
  const headers = (await page.locator("table thead th").allInnerTexts()).map((h) => h.replace(/[⇅↑↓]/g, "").trim()).filter(Boolean);
  expect(headers).toEqual(COLS);
  await page.getByLabel("페이지 크기").selectOption("50");
  const badge = page.locator("table tbody .badge", { hasText: "고위험" }).first();
  await expect(badge).toBeVisible();
  await expect(badge).toHaveClass(/bg-red-600/);

  await page.getByRole("link", { name: "등록" }).click();
  await page.getByLabel("프로젝트명").selectOption({ index: 1 });
  const info = page.getByTestId("project-info");
  for (const k of ["본부", "수행팀", "BM", "착공일", "준공일", "수주(예상)금액", "수행PM"]) await expect(info).toContainText(k);
  await expect(info).toContainText("네트워크사업본부");
});
