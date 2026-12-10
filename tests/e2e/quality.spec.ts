import { test, expect } from "@playwright/test";
import { listReady, login } from "./helpers";

test("품질평가: 시행 → 임시저장 → 등록완료 → 수검자검수 → 확인자검수 순서만 허용", async ({ page }) => {
  await login(page, "관리자");
  await page.goto("/quality/W05S10");
  await expect(page.getByRole("link", { name: "수행품질평가 시행" })).toBeVisible();
  await expect(page.getByRole("button", { name: "수행품질평가 삭제" })).toBeVisible();
  await page.getByRole("link", { name: "수행품질평가 시행" }).click();
  await page.getByLabel("프로젝트명").selectOption({ index: 2 });
  await page.getByLabel("파트너사명").selectOption({ index: 2 });
  await page.getByLabel("평가분야").selectOption("안전관리");
  await page.getByLabel("수검자").fill("E2E수검자");
  await page.getByLabel("확인자").fill("박안전");
  await page.getByRole("button", { name: "저장" }).click();
  await page.waitForURL(/\/quality\/W05S10(\?|$)/);
  await listReady(page);
  await page.getByLabel("수검자").fill("E2E수검자");
  await page.getByLabel("상태").selectOption("임시저장");
  await page.getByRole("button", { name: "검색" }).click();
  await page.waitForLoadState("networkidle");
  await page.locator("table tbody tr").first().getByRole("button").first().click();
  await page.waitForURL(/\/quality\/W05S10\/\d+$/);
  const id = Number(page.url().split("/").pop());

  // 단계 건너뛰기 거부
  const skip = await page.request.post(`/api/qualityEvaluation/${id}/transition?screen=W05S10`, { data: { to: "확인자검수" } });
  expect(skip.status()).toBe(409);

  for (const step of ["등록완료", "수검자검수", "확인자검수"]) {
    await page.goto(`/quality/W05S10/${id}`);
    await expect(page.getByTestId("status-line")).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: `${step} 처리` }).click();
    await page.waitForURL(/\/quality\/W05S10(\?|$)/);
  }
  await page.goto(`/quality/W05S10/${id}`);
  await expect(page.getByTestId("status-line")).toContainText("상태: 확인자검수");
  await expect(page.getByRole("button", { name: /처리$/ })).toHaveCount(0);
  const back = await page.request.post(`/api/qualityEvaluation/${id}/transition?screen=W05S10`, { data: { to: "임시저장" } });
  expect(back.status()).toBe(409);
});

test("품질평가대상 조회는 조회 전용", async ({ page }) => {
  await login(page);
  await page.goto("/quality/W05S06");
  await listReady(page);
  await expect(page.getByTestId("list-count")).not.toHaveText("(0)");
  await expect(page.locator("table tbody tr").first().getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "엑셀 다운로드" })).toBeVisible();
});

test("지도: BM 무선 + 공사중 선택 시 해당 마커만 남는다", async ({ page }) => {
  await login(page);
  await page.goto("/map");
  const markers = page.locator(".leaflet-marker-icon [data-bm]");
  await expect(markers.first()).toBeAttached();
  const all = await markers.count();
  await page.getByLabel("BM").selectOption("무선");
  await page.getByLabel("사업장 상태").selectOption("공사중");
  await expect(page.getByTestId("marker-count")).not.toHaveText(`${all}`);
  const n = Number(await page.getByTestId("marker-count").innerText());
  expect(n).toBeGreaterThan(0);
  await expect(markers).toHaveCount(n);
  for (let i = 0; i < n; i++) {
    await expect(markers.nth(i)).toHaveAttribute("data-bm", "무선");
    await expect(markers.nth(i)).toHaveAttribute("data-status", "공사중");
  }
  if (n > 0) {
    await page.locator(".leaflet-marker-icon").first().click();
    const popup = page.locator(".leaflet-popup-content");
    await expect(popup).toContainText("사업장");
    await expect(popup).toContainText("PM");
  }
});
