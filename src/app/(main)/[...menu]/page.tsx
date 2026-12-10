import { notFound } from "next/navigation";
import { LEAF_MENUS } from "@/config/menu";
import { getScreen } from "@/config/screens";
import ScreenView from "@/components/ScreenView";

/**
 * 설정 기반 화면 라우팅.
 *   /메뉴경로          → 목록
 *   /메뉴경로/add      → 등록
 *   /메뉴경로/{id}     → 상세/수정
 */
export default async function MenuPage({ params }: { params: Promise<{ menu: string[] }> }) {
  const segs = (await params).menu.map(decodeURIComponent);
  const path = "/" + segs.join("/");
  const last = segs[segs.length - 1];

  let menu = LEAF_MENUS.find((m) => m.href === path);
  let mode: "list" | "add" | "detail" = "list";
  let id: number | undefined;
  if (!menu) {
    const base = "/" + segs.slice(0, -1).join("/");
    menu = LEAF_MENUS.find((m) => m.href === base);
    if (menu && last === "add") mode = "add";
    else if (menu && /^\d+$/.test(last)) {
      mode = "detail";
      id = Number(last);
    } else notFound();
  }
  const screen = getScreen(menu!.code);
  if (!screen) notFound();
  if (mode === "add" && !(screen.actions.includes("add") || screen.actions.includes("write"))) notFound();
  if (mode === "detail" && screen.readOnly) notFound();

  return <ScreenView code={menu!.code} mode={mode} id={id} listHref={menu!.href!} />;
}
