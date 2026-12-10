import { NextResponse } from "next/server";
import { ROLE_COOKIE } from "@/lib/auth";

export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.delete(ROLE_COOKIE);
  return res;
}
