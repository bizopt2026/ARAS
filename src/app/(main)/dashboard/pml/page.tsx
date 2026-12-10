import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { getTodo, type Progress } from "@/lib/dashboard";
import { addDays, fmtDate, fmtKoreanDate, fmtMoney } from "@/lib/format";
import RateDonut from "@/components/dashboard/RateDonut";
import { Stat, TodoCard } from "@/components/dashboard/TodoCard";

export const dynamic = "force-dynamic";

const q = (base: string, params: Record<string, string>) => `${base}?${new URLSearchParams(params).toString()}`;

function ProgressBlock({ title, p, href }: { title: string; p: Progress; href: string }) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-line p-3">
      <RateDonut value={p.rate} size={96} />
      <div className="flex-1">
        <h3 className="mb-1 text-[13.5px] font-bold">{title}</h3>
        <Stat label="TOTAL" value={p.total} href={href} />
        <Stat label="완료" value={p.done} href={href} />
        <Stat label="미완료" value={p.total - p.done} href={href} tone={p.total - p.done > 0 ? "red" : "gray"} />
      </div>
    </div>
  );
}

const SHORTCUTS = [
  { label: "My 프로젝트 안전관리 필수서류", href: "/project/list/W02S01", accent: true },
  { label: "안전보건관리 수행계획서", href: "/safety/W07S20" },
  { label: "안전보건 교육일지", href: "/safety/W07S16" },
  { label: "안전점검의 날 행사", href: "/safety/W07S22" },
  { label: "협의체 회의록", href: "/safety/W07S23" },
  { label: "사업장 합동 안전점검", href: "/safety/W07S24" },
  { label: "산업안전 보건관리비", href: "/safety/W07S25" },
];

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const now = new Date();
  const t = await getTodo(user.name, now);
  const T = fmtDate(now);
  const TM = fmtDate(addDays(now, 1));
  const daily = (d: string) => q("/safety/W07S08", { workDateFrom: d, workDateTo: d });

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-xl font-bold">{user.name}님 To-Do List</h1>
        <span className="text-[13px] text-gray-500">{fmtKoreanDate(now)}</span>
      </div>

      <div className="grid grid-cols-[1fr_1fr_1.4fr] gap-5">
        <TodoCard title="오늘의 할 일">
          <div className="flex items-center gap-4">
            <RateDonut value={t.today.rate} />
            <div className="flex-1">
              <Stat label="오늘 작업 사업장" value={t.today.total} href={daily(T)} />
              <Stat label="완료" value={t.today.done} href={daily(T)} />
              <Stat label="미완료" value={Math.max(0, t.today.total - t.today.done)} href={daily(T)} tone="red" />
            </div>
          </div>
          <div className="mt-3 border-t border-line pt-3">
            <p className="mb-1 px-2 text-[12px] font-bold text-gray-500">내일 사업장</p>
            <Stat label="작업있음" value={t.tomorrow.work} href={daily(TM)} />
            <Stat label="작업없음" value={t.tomorrow.noWork} href={daily(TM)} tone="gray" />
            <Stat label="미결함" value={t.pending} href={q("/safety/W07S16", { approvalStatus: "요청" })} tone="red" />
          </div>
        </TodoCard>

        <TodoCard title="신규 프로젝트에서 해야할 일">
          <Stat label="사업장 미배치" value={t.newProject.unassigned} unit="개" href={q("/project/list/W02S01", { siteAssigned: "X" })} tone="red" />
          <Stat label="고위험 프로젝트 미선정" value={t.newProject.highRiskUnselected} unit="개" href="/project/list/W02S01" tone="red" />
          <div className="mt-3">
            <ProgressBlock title="최초 위험성 평가" p={t.newProject.firstRisk} href={q("/safety/W07S04", { registered: "미등록" })} />
          </div>
        </TodoCard>

        <TodoCard title="MY 프로젝트에서 해야할 일">
          <div className="grid gap-3">
            <ProgressBlock title="수행품질평가" p={t.my.quality} href="/quality/W05S10" />
            <ProgressBlock title="수시위험성평가 회의" p={t.my.riskMeeting} href="/safety/W07S12" />
            <ProgressBlock title="정기위험성평가표" p={t.my.regularRisk} href="/safety/W07S06" />
          </div>
        </TodoCard>
      </div>

      <nav aria-label="바로가기" className="grid grid-cols-7 gap-3">
        {SHORTCUTS.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={
              s.accent
                ? "flex h-20 items-center justify-center rounded-xl bg-green-600 px-3 text-center text-[13px] font-bold text-white hover:bg-green-700"
                : "card flex h-20 items-center justify-center px-3 text-center text-[13px] font-medium hover:text-brand"
            }
          >
            {s.label}
          </Link>
        ))}
      </nav>

      <section className="card p-5">
        <h2 className="mb-3 text-[15px] font-bold">
          프로젝트 현황 <span className="text-brand">({t.projects.length})</span>
        </h2>
        <div className="overflow-x-auto rounded border border-line">
          <table className="w-full min-w-max text-[13px]">
            <thead className="bg-label">
              <tr>
                {["구분", "프로젝트코드", "프로젝트명", "PM", "수주금액", "사업장 수", "PiMS실적(공정률)", "고위험 프로젝트", "위험성평가(최초·수시·정기)", "일일안전 활동보고", "수행품질평가", "준공일"].map((h) => (
                  <th key={h} className="h-10 px-2 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.projects.length === 0 && (
                <tr>
                  <td colSpan={12} className="h-24 text-center text-gray-500">
                    검색결과가 없습니다.
                  </td>
                </tr>
              )}
              {t.projects.map((p) => (
                <tr key={p.id} className="border-t border-line text-center hover:bg-blue-50/50">
                  <td className="h-10 px-2">{p.status}</td>
                  <td className="px-2">{p.code}</td>
                  <td className="px-2 text-left">{p.name}</td>
                  <td className="px-2">{p.pmName}</td>
                  <td className="px-2 text-right">{fmtMoney(p.amount)}</td>
                  <td className="px-2">{p.siteCount}</td>
                  <td className="px-2">{p.pimsRate}%</td>
                  <td className={p.highRisk === "고위험" ? "px-2 font-bold text-red-600" : "px-2"}>{p.highRisk}</td>
                  <td className="px-2">
                    {p.riskFirst} · {p.riskMoment} · {p.riskRegular}
                  </td>
                  <td className="px-2">{p.dailyToday}</td>
                  <td className="px-2">{p.quality}</td>
                  <td className="px-2">{p.endDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
