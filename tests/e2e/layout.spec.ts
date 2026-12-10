import { test, expect } from "@playwright/test";

const TOP = ["님", "PiMS", "지도", "프로젝트관리", "현장관리", "안전보건관리", "교육자료", "안전관리 게시판", "수행품질평가", "게시판"];

test("관리자 로그인 → 대시보드, 사이드바 1단계 10개, 안전보건관리 하위 14개, TEST 띠", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "관리자" }).click();
  await expect(page).toHaveURL(/\/dashboard\/pml/);

  await expect(page.getByTestId("test-banner")).toHaveText("TEST 환경 — 실제 아라스가 아닙니다");

  const top = page.getByTestId("menu-top");
  await expect(top).toHaveCount(10);
  for (let i = 0; i < TOP.length; i++) {
    await expect(top.nth(i)).toContainText(TOP[i]);
  }

  await page.getByTestId("menu-top").filter({ hasText: "안전보건관리" }).click();
  const children = page.getByTestId("menu-children").filter({ visible: true }).getByRole("link");
  await expect(children).toHaveCount(14);

  // 아코디언: 다른 메뉴를 열면 앞 메뉴는 닫힌다
  await page.getByTestId("menu-top").filter({ hasText: "현장관리" }).click();
  await expect(page.getByTestId("menu-children").filter({ visible: true })).toHaveCount(1);
  await expect(page.getByTestId("menu-children").filter({ visible: true }).getByRole("link")).toHaveCount(4);
});

test("로그인 없이 접근하면 로그인 화면으로", async ({ page }) => {
  await page.goto("/dashboard/pml");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByTestId("test-banner")).toBeVisible();
});
