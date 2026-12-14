import { requireRole } from "@/lib/auth/authorization";
import { MemberDashboard } from "@/features/member/member-dashboard";
export default async function Page() {
  await requireRole("member");
  return <MemberDashboard />;
}
