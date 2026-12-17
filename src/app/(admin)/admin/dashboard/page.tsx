import { Dashboard } from "@/features/dashboard/dashboard";
import { requireRole } from "@/lib/auth/authorization";
export default async function Page() {
  await requireRole("admin");
  return <Dashboard />;
}
