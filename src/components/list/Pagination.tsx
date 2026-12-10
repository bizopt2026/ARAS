"use client";

import clsx from "clsx";
import { PAGE_SIZES } from "@/lib/list/query";

type Props = { page: number; size: number; total: number; onPage: (p: number) => void; onSize: (s: number) => void };

export default function Pagination({ page, size, total, onPage, onSize }: Props) {
  const last = Math.max(1, Math.ceil(total / size));
  const start = Math.floor((page - 1) / 10) * 10 + 1;
  const pages = Array.from({ length: Math.min(10, last - start + 1) }, (_, i) => start + i);
  const nav = "flex h-7 min-w-7 items-center justify-center rounded px-1.5 text-[13px] disabled:opacity-30";
  return (
    <div className="relative mt-4 flex items-center justify-center gap-1">
      <button className={nav} aria-label="처음" disabled={page === 1} onClick={() => onPage(1)}>
        ≪
      </button>
      <button className={nav} aria-label="이전" disabled={page === 1} onClick={() => onPage(page - 1)}>
        ‹
      </button>
      {pages.map((p) => (
        <button key={p} className={clsx(nav, p === page ? "bg-brand font-bold text-white" : "hover:bg-gray-100")} aria-current={p === page ? "page" : undefined} onClick={() => onPage(p)}>
          {p}
        </button>
      ))}
      <button className={nav} aria-label="다음" disabled={page >= last} onClick={() => onPage(page + 1)}>
        ›
      </button>
      <button className={nav} aria-label="마지막" disabled={page >= last} onClick={() => onPage(last)}>
        ≫
      </button>
      <div className="absolute right-0 w-24">
        <select aria-label="페이지 크기" className="input" value={size} onChange={(e) => onSize(Number(e.target.value))}>
          {PAGE_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}개씩
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
