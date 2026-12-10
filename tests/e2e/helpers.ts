import type { Page } from "@playwright/test";

export async function login(page: Page, label: "관리자" | "PM" | "파트너사" | "안전보건실" = "관리자") {
  await page.goto("/login");
  await page.getByRole("button", { name: label, exact: true }).click();
  await page.waitForURL(/\/dashboard\/pml/);
}

/** 그리드의 특정 헤더 열 값들 */
export async function columnValues(page: Page, header: string) {
  await page.waitForLoadState("networkidle");
  await page.locator('table[aria-busy="false"]').first().waitFor();
  const headers = await page.locator("table thead th").allInnerTexts();
  const idx = headers.findIndex((h) => h.replace(/[⇅↑↓]/g, "").trim() === header);
  if (idx < 0) throw new Error(`no column ${header}: ${headers.join("|")}`);
  return page.locator(`table tbody tr td:nth-child(${idx + 1})`).allInnerTexts();
}

/** 목록 화면이 하이드레이션되고 첫 조회가 끝날 때까지 기다린다. */
export async function listReady(page: Page) {
  await page.locator('table[aria-busy="false"]').first().waitFor();
}
