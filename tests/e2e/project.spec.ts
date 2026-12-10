import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import * as XLSX from "xlsx";
import { login, columnValues } from "./helpers";

test("프로젝트관리: 진행상태 수주/수행 + BM 무선 검색, 엑셀 다운로드", async ({ page }) => {
  await login(page);
  await page.goto("/project/list/W02S01");
  await expect(page.getByRole("heading", { name: "프로젝트관리", level: 1 })).toBeVisible();
  await page.getByLabel("진행상태").selectOption("수주/수행");
  await page.getByLabel("사업분류(BM)").selectOption("무선");
  await page.getByRole("button", { name: "검색" }).click();
  await expect(page).toHaveURL(/status=/);
  await expect(page.getByTestId("list-count")).not.toHaveText("(0)");
  const statuses = await columnValues(page, "진행상태");
  const bms = await columnValues(page, "BM");
  expect(statuses.length).toBeGreaterThan(0);
  expect(statuses.every((s) => s === "수주/수행")).toBe(true);
  expect(bms.every((s) => s === "무선")).toBe(true);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "엑셀 다운로드" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^프로젝트관리_\d{8}\.xlsx$/);
  const wb = XLSX.read(readFileSync(await download.path()));
  const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[wb.SheetNames[0]], { header: 1 });
  expect(rows[0][0]).toBe("프로젝트코드");
  expect(rows.slice(1).every((r) => r[1] === "수주/수행")).toBe(true);
});

test("현장관리 4개 화면과 공정분류설정이 열린다", async ({ page }) => {
  await login(page);
  for (const [href, title] of [
    ["/site/list", "현장정보"],
    ["/work/manager/list", "현장관리"],
    ["/work/ocr/list", "OCR데이터관리"],
  ]) {
    await page.goto(href);
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(page.getByTestId("list-count")).toBeVisible();
  }
  await page.goto("/work/code/list");
  await expect(page.getByRole("heading", { name: "공정분류설정", level: 1 })).toBeVisible();
  await page.getByLabel("프로젝트 선택").selectOption({ index: 5 });
  await page.getByRole("button", { name: "추가" }).click();
  await page.getByLabel("새 공정대분류").fill("테스트대분류");
  await page.getByLabel("새 공정중분류").fill("테스트중분류");
  await page.getByRole("button", { name: "선택항목 저장" }).click();
  await expect(page.getByText("저장되었습니다.")).toBeVisible();
  await page.reload();
  await page.getByLabel("프로젝트 선택").selectOption({ index: 5 });
  await expect(page.getByRole("cell", { name: "테스트중분류" }).first()).toBeVisible();
});
