import { getCurrentUser } from "@/lib/session";
import { roleInfo } from "@/lib/auth";

export default async function UserPage() {
  const user = await getCurrentUser();
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">사용자 정보</h1>
      <section className="card max-w-xl p-5 text-[14px]">
        <dl className="grid grid-cols-[120px_1fr] gap-y-2">
          <dt className="text-gray-500">이름</dt>
          <dd className="font-medium">{user.name}</dd>
          <dt className="text-gray-500">역할</dt>
          <dd className="font-medium">{roleInfo(user.role).label}</dd>
        </dl>
        <p className="mt-4 text-[13px] text-gray-500">테스트 환경의 가상 사용자입니다. 역할을 바꾸려면 로그아웃 후 다시 선택하세요.</p>
      </section>
    </div>
  );
}
