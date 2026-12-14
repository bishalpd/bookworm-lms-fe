import { requireRole } from "@/lib/auth/authorization";
import { MemberInventory } from "@/features/member/member-inventory";
export default async function Page() {
  await requireRole("member");
  return <MemberInventory />;
}
