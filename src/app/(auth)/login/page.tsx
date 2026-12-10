import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ROLES, ROLE_COOKIE, isRole } from "@/lib/auth";

async function login(formData: FormData) {
  "use server";
  const role = formData.get("role");
  if (!isRole(role)) return;
  (await cookies()).set(ROLE_COOKIE, role, { path: "/", httpOnly: false, sameSite: "lax" });
  redirect("/dashboard/pml");
}

export default function LoginPage() {
  return (
    <main className="flex min-h-[calc(100vh-28px)] items-center justify-center bg-side">
      <div className="card w-[420px] p-8">
        <h1 className="text-2xl font-extrabold">
          아라스 <span className="text-red-600">TEST</span>
        </h1>
        <p className="mt-1 text-[13px] text-gray-500">
          테스트용 목업 로그인입니다. 계정·비밀번호를 받지 않습니다. 역할을 선택하세요.
        </p>
        <form action={login} className="mt-6 grid grid-cols-2 gap-3">
          {ROLES.map((r) => (
            <button key={r.role} name="role" value={r.role} className="btn btn-line h-14 text-[15px]">
              {r.label}
            </button>
          ))}
        </form>
      </div>
    </main>
  );
}
