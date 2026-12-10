import { test, expect } from "@playwright/test";
import { LEAF_MENUS } from "../../src/config/menu";
import { login } from "./helpers";

test("사이드바 모든 메뉴: 404 없음, 제목·TEST 띠 표시", async ({ page }) => {
  test.setTimeout(240_000);
  await login(page);
  for (const m of [...LEAF_MENUS, { href: "/map", label: "" }, { href: "/user", label: "사용자 정보" }]) {
    const res = await page.goto(m.href!);
    expect(res?.status(), m.href).toBeLessThan(400);
    await expect(page.getByTestId("test-banner"), m.href).toBeVisible();
    if (m.label) await expect(page.getByRole("heading", { level: 1 }).first(), m.href).toHaveText(m.label);
  }
});

test("양식 다운로드는 가상 양식 xlsx", async ({ page }) => {
  await login(page);
  await page.goto("/safety/W07S16");
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "양식 다운로드" }).click()]);
  expect(d.suggestedFilename()).toMatch(/\.xlsx$/);
});
