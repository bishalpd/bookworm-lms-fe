import { requireRole } from "@/lib/auth/authorization";
import { MemberCatalog } from "@/features/member/member-catalog";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireRole("member");
  const { tab } = await searchParams;
  return (
    <MemberCatalog
      key={tab === "returned" ? "returned" : "borrowed"}
      tab={tab === "returned" ? "returned" : "borrowed"}
    />
  );
}
