// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ScreenConfig } from "@/lib/list/types";
import { fmtDate, addDays } from "@/lib/format";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/test",
}));

import ListPage from "@/components/list/ListPage";

const config: ScreenConfig = {
  menuCode: "T00",
  title: "테스트 목록",
  resource: "project",
  filters: [
    { key: "name", label: "프로젝트명", type: "text" },
    { key: "status", label: "진행상태", type: "select", options: ["수주 전", "수주/수행"] },
    { key: "createdAt", label: "등록일", type: "dateRange" },
  ],
  columns: [
    { key: "code", header: "프로젝트코드", sortable: true },
    { key: "name", header: "프로젝트명", sortable: true },
    { key: "amount", header: "금액", format: "money" },
  ],
  actions: ["excel"],
  checkable: true,
};

const allRows = Array.from({ length: 45 }, (_, i) => ({ id: i + 1, code: `P${String(i + 1).padStart(2, "0")}`, name: `테스트 ${i + 1}`, amount: 1000 * (i + 1) }));

let fetchMock: ReturnType<typeof vi.fn>;
function mockApi(rows: typeof allRows) {
  fetchMock = vi.fn(async (url: string) => {
    const u = new URL(url, "http://x");
    const size = Number(u.searchParams.get("size") ?? 10);
    const page = Number(u.searchParams.get("page") ?? 1);
    const [sk, dir] = (u.searchParams.get("sort") ?? "").split(",");
    const sorted = [...rows];
    if (sk) sorted.sort((a, b) => String(a[sk as "code"]).localeCompare(String(b[sk as "code"])) * (dir === "desc" ? -1 : 1));
    return new Response(JSON.stringify({ rows: sorted.slice((page - 1) * size, page * size), total: rows.length }));
  });
  vi.stubGlobal("fetch", fetchMock);
}

describe("ListPage", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("결과 0건 → '검색결과가 없습니다.' 와 (0)", async () => {
    mockApi([]);
    render(<ListPage config={config} />);
    expect(await screen.findByText("검색결과가 없습니다.")).toBeInTheDocument();
    expect(screen.getByTestId("list-count")).toHaveTextContent("(0)");
  });

  it("기간 시작 > 종료 → 안내 문구, API 호출 없음", async () => {
    mockApi(allRows);
    render(<ListPage config={config} />);
    await screen.findByText("P01");
    const calls = fetchMock.mock.calls.length;
    const user = userEvent.setup();
    const from = screen.getByLabelText("등록일 시작");
    const to = screen.getByLabelText("등록일 종료");
    await user.clear(from);
    await user.type(from, "2026-12-20");
    await user.clear(to);
    await user.type(to, "2026-12-01");
    await user.click(screen.getByRole("button", { name: "검색" }));
    expect(await screen.findByText("시작일이 종료일보다 늦습니다.")).toBeInTheDocument();
    expect(fetchMock.mock.calls.length).toBe(calls);
  });

  it("헤더 클릭 → 오름/내림 정렬 토글", async () => {
    mockApi(allRows);
    render(<ListPage config={config} />);
    await screen.findByText("P01");
    const user = userEvent.setup();
    await user.click(screen.getByRole("columnheader", { name: /프로젝트코드/ }));
    await waitFor(() => expect(fetchMock.mock.lastCall![0]).toContain("sort=code%2Casc"));
    await user.click(screen.getByRole("columnheader", { name: /프로젝트코드/ }));
    await waitFor(() => expect(fetchMock.mock.lastCall![0]).toContain("sort=code%2Cdesc"));
    expect(await screen.findByText("P45")).toBeInTheDocument();
  });

  it("페이지 크기 20 → 20행", async () => {
    mockApi(allRows);
    render(<ListPage config={config} />);
    await screen.findByText("P01");
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(11);
    await userEvent.setup().selectOptions(screen.getByLabelText("페이지 크기"), "20");
    await waitFor(() => expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(21));
    expect(screen.getByTestId("list-count")).toHaveTextContent("(45)");
  });

  it("초기화 → 모든 필터 기본값, 기간 = 오늘-1 ~ 오늘+1", async () => {
    mockApi(allRows);
    render(<ListPage config={config} />);
    await screen.findByText("P01");
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("프로젝트명"), "abc");
    await user.selectOptions(screen.getByLabelText("진행상태"), "수주 전");
    const from = screen.getByLabelText("등록일 시작");
    await user.clear(from);
    await user.type(from, "2020-01-01");
    await user.click(screen.getByRole("button", { name: "초기화" }));
    const today = new Date();
    expect(screen.getByLabelText("프로젝트명")).toHaveValue("");
    expect(screen.getByLabelText("진행상태")).toHaveValue("");
    expect(screen.getByLabelText("등록일 시작")).toHaveValue(fmtDate(addDays(today, -1)));
    expect(screen.getByLabelText("등록일 종료")).toHaveValue(fmtDate(addDays(today, 1)));
  });
});
