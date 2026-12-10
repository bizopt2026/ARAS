"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { MENU, findMenuByPath } from "@/config/menu";

export default function Sidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const current = findMenuByPath(pathname);
  const initialOpen = MENU.find((m) => m.children?.some((c) => c.code === current?.code))?.code ?? null;
  const [open, setOpen] = useState<string | null>(initialOpen);

  return (
    <aside className="fixed top-7 bottom-0 left-0 z-[1000] flex w-[240px] flex-col bg-side text-[13.5px] text-gray-300">
      <Link href="/dashboard/pml" className="flex h-14 items-center px-5 text-lg font-extrabold text-white">
        아라스 <span className="ml-1 rounded bg-red-600 px-1.5 text-xs leading-5">TEST</span>
      </Link>
      <nav className="flex-1 overflow-y-auto pb-6">
        {MENU.map((m) => {
          const label = m.label.replace("{name}", userName);
          const isOpen = open === m.code;
          const activeTop = (m.href && pathname.startsWith(m.href)) || m.children?.some((c) => c.code === current?.code);
          const cls = clsx(
            "flex w-full items-center justify-between px-5 py-2.5 text-left hover:bg-side-hover",
            activeTop && "font-bold text-white",
          );
          if (m.external) {
            return (
              <span key={m.code} data-testid="menu-top" className={clsx(cls, "cursor-not-allowed opacity-60")} title="테스트 환경에서는 외부 시스템 링크를 열지 않습니다.">
                {label} <span className="text-[11px]">↗</span>
              </span>
            );
          }
          if (!m.children) {
            return (
              <Link key={m.code} data-testid="menu-top" href={m.href!} className={cls}>
                {label}
              </Link>
            );
          }
          return (
            <div key={m.code}>
              <button data-testid="menu-top" type="button" className={cls} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : m.code)}>
                {label}
                <span className={clsx("text-[10px] transition-transform", isOpen && "rotate-180")}>▼</span>
              </button>
              <div data-testid="menu-children" hidden={!isOpen} className="bg-black/20 py-1">
                {m.children.map((c) => (
                  <Link
                    key={c.code}
                    href={c.href!}
                    className={clsx(
                      "block py-2 pr-4 pl-8 text-[13px] hover:text-white",
                      current?.code === c.code ? "font-bold text-white" : "text-gray-400",
                    )}
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
