import { getCurrentUser } from "@/lib/session";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  return <h1 className="text-xl font-bold">{user.name}님 To-Do List</h1>;
}
