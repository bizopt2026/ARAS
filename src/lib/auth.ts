// 목업 인증: 역할만 쿠키에 저장한다. 실제 계정·비밀번호는 받지 않는다.
export type Role = "ADMIN" | "PM" | "PARTNER" | "SAFETY";

export const ROLE_COOKIE = "aras_test_role";

export const ROLES: { role: Role; label: string; userName: string; team: string }[] = [
  { role: "ADMIN", label: "관리자", userName: "홍길동", team: "안전보건팀" },
  { role: "PM", label: "PM", userName: "김테스트", team: "무선구축1팀" },
  { role: "PARTNER", label: "파트너사", userName: "이협력", team: "가나테크" },
  { role: "SAFETY", label: "안전보건실", userName: "박안전", team: "안전보건실" },
];

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && ROLES.some((r) => r.role === v);
}

export function roleInfo(role: Role) {
  return ROLES.find((r) => r.role === role)!;
}
