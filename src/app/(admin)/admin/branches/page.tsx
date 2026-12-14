import { requireRole } from "@/lib/auth/authorization";
import { BranchesPage } from "@/features/branches/branches-page";
export default async function Page() {
  await requireRole("admin");
  return <BranchesPage />;
}
