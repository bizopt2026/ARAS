import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test("대시보드: 제목·날짜, 카드 3개, 달성율 도넛, 바로가기 7개, 숫자 클릭 시 필터 이동", async ({ page }) => {
  await login(page, "PM");
  await expect(page.getByRole("heading", { name: "김테스트님 To-Do List" })).toBeVisible();
  await expect(page.getByText(/\d{4}년 \d{1,2}월 \d{1,2}일 [일월화수목금토]/)).toBeVisible();
  for (const c of ["오늘의 할 일", "신규 프로젝트에서 해야할 일", "MY 프로젝트에서 해야할 일"]) await expect(page.getByRole("heading", { name: c })).toBeVisible();
  const rates = page.getByTestId("rate");
  await expect(rates).toHaveCount(5);
  for (const r of await rates.allInnerTexts()) expect(r).toMatch(/^\d{1,3}%$/);
  await expect(page.getByRole("navigation", { name: "바로가기" }).getByRole("link")).toHaveCount(7);
  await expect(page.getByRole("heading", { name: /프로젝트 현황/ })).toBeVisible();

  await page.getByRole("link", { name: /사업장 미배치/ }).click();
  await expect(page).toHaveURL(/\/project\/list\/W02S01\?.*siteAssigned=X/);
  await expect(page.getByLabel("사업장배치")).toHaveValue("X");
});
