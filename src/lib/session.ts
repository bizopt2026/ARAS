import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ROLE_COOKIE, isRole, roleInfo, type Role } from "./auth";

/** 현재 역할(쿠키). 없으면 로그인 화면으로 보낸다. */
export async function getCurrentRole(): Promise<Role> {
  const v = (await cookies()).get(ROLE_COOKIE)?.value;
  if (!isRole(v)) redirect("/login");
  return v;
}

export async function getCurrentUser() {
  const role = await getCurrentRole();
  return { role, name: roleInfo(role).userName };
}
