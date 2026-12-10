import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE, isRole, roleInfo } from "@/lib/auth";
import { getScreen } from "@/config/screens";
import { getResource, type Ctx, type ResourceDef } from "./resources";
import type { ScreenConfig } from "@/lib/list/types";

export const err = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status });

type Resolved = { def: ResourceDef; screen: ScreenConfig; ctx: Ctx };

/** 리소스 화이트리스트·화면 설정·역할을 확인한다. 실패 시 응답을 돌려준다. */
export function resolve(req: NextRequest, resource: string): Resolved | NextResponse {
  const def = getResource(resource);
  if (!def) return err("허용되지 않은 리소스입니다.", 404);
  const screen = getScreen(req.nextUrl.searchParams.get("screen"));
  if (!screen || screen.resource !== resource) return err("화면 정보가 올바르지 않습니다.", 400);
  const role = req.cookies.get(ROLE_COOKIE)?.value;
  if (!isRole(role)) return err("로그인이 필요합니다.", 401);
  const ctx: Ctx = { role, userName: roleInfo(role).userName, userTeam: roleInfo(role).team, params: { ...(screen.params ?? {}) } };
  return { def, screen, ctx };
}
