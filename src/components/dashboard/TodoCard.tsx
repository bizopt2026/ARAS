import Link from "next/link";
import clsx from "clsx";

export function TodoCard({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={clsx("card p-5", className)}>
      <h2 className="mb-4 text-[15px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** 숫자 클릭 시 해당 목록 화면으로 필터를 걸고 이동 */
export function Stat({ label, value, href, unit = "건", tone }: { label: string; value: number; href: string; unit?: string; tone?: "red" | "blue" | "gray" }) {
  return (
    <Link href={href} className="group flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-gray-50">
      <span className="text-[13px] whitespace-nowrap text-gray-600">{label}</span>
      <span className={clsx("text-[17px] font-bold whitespace-nowrap tabular-nums group-hover:underline", tone === "red" ? "text-red-600" : tone === "gray" ? "text-gray-500" : "text-brand")}>
        {value.toLocaleString("ko-KR")}
        <span className="ml-0.5 text-[12px] font-normal text-gray-500">{unit}</span>
      </span>
    </Link>
  );
}
