"use client";

import { Suspense } from "react";
import { getScreen } from "@/config/screens";
import ListPage from "./list/ListPage";
import FormPage from "./form/FormPage";

/** 메뉴코드로 화면 설정을 찾아 목록/등록/상세를 그린다. (설정에 함수가 있어 클라이언트에서 해석) */
export default function ScreenView({ code, mode, id, listHref }: { code: string; mode: "list" | "add" | "detail"; id?: number; listHref: string }) {
  const config = getScreen(code);
  if (!config) return <p>화면 설정이 없습니다: {code}</p>;
  if (mode === "list")
    return (
      <Suspense>
        <ListPage config={config} />
      </Suspense>
    );
  return <FormPage key={`${code}-${id ?? "new"}`} config={config} id={id} listHref={listHref} />;
}
