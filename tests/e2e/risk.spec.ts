import { test, expect } from "@playwright/test";
import { login, columnValues } from "./helpers";

test("최초 위험성평가: 등록여부 필터, 착공 7일 경과 미등록은 빨간 글씨", async ({ page }) => {
  await login(page);
  await page.goto("/safety/W07S04");
  await expect(page.getByText("프로젝트 착공일로부터 7일 이내 최초위험성평가를 등록하시길 바랍니다.")).toBeVisible();

  await page.getByLabel("등록여부").selectOption("미등록");
  await page.getByRole("button", { name: "검색" }).click();
  await expect(page).toHaveURL(/registered=/);
  const vals = await columnValues(page, "등록여부");
  expect(vals.length).toBeGreaterThan(0);
  expect(vals.every((v) => v === "미등록")).toBe(true);
  await expect(page.locator("table tbody tr.text-red-600").first()).toBeVisible();

  await page.getByLabel("등록여부").selectOption("등록");
  await page.getByRole("button", { name: "검색" }).click();
  const reg = await columnValues(page, "등록여부");
  expect(reg.length).toBeGreaterThan(0);
  expect(reg.every((v) => v === "등록")).toBe(true);
  await expect(page.locator("table tbody tr.text-red-600")).toHaveCount(0);
});

test("수시·정기 위험성평가, 회의 화면 안내문과 검토상태/작성구분 필터", async ({ page }) => {
  await login(page);
  await page.goto("/safety/W07S05");
  await expect(page.getByText("최초 위험성평가 실시 후 매월마다(30일 이내) 수시 위험성평가표를 등록하시기 바랍니다.")).toBeVisible();
  await expect(page.getByLabel("검토상태")).toBeVisible();
  await page.goto("/safety/W07S06");
  await expect(page.getByRole("heading", { name: "정기 위험성평가표 관리", level: 1 })).toBeVisible();
  await page.goto("/safety/W07S12");
  await expect(page.getByText("위험성평가 회의는 매월 1회 실시후 등록하시기 바랍니다.")).toBeVisible();
  await expect(page.getByLabel("작성구분")).toBeVisible();
  await expect(page.getByRole("link", { name: "샘플 다운로드" })).toBeVisible();
});
