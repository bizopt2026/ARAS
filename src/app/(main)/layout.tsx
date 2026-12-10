import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { getCurrentUser } from "@/lib/session";
import { roleInfo } from "@/lib/auth";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <div className="min-h-[calc(100vh-28px)]">
      <Sidebar userName={user.name} />
      <div className="ml-[240px] min-w-[1040px]">
        <Header userName={user.name} roleLabel={roleInfo(user.role).label} />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
