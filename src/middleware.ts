import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE, isRole } from "@/lib/auth";

// 로그인 없이 열 수 있는 경로: 로그인, 안전신문고 모바일 신고, 그 신고용 API
const PUBLIC = [/^\/login/, /^\/sinmungo_m/, /^\/api\/public\//, /^\/api\/auth\//];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((r) => r.test(pathname))) return NextResponse.next();
  if (isRole(req.cookies.get(ROLE_COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico|templates/|.*\\.(?:png|jpg|svg|css|js)$).*)"],
};
