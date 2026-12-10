"use client";

import { useEffect, useState } from "react";
import { ROLE_COOKIE, isRole, type Role } from "@/lib/auth";

export function readRole(): Role | null {
  if (typeof document === "undefined") return null;
  const v = document.cookie
    .split("; ")
    .find((c) => c.startsWith(ROLE_COOKIE + "="))
    ?.split("=")[1];
  return isRole(v) ? v : null;
}

export function useRole(): Role | null {
  const [role, setRole] = useState<Role | null>(null);
  useEffect(() => setRole(readRole()), []);
  return role;
}
