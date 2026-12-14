import { UsersPage } from "@/features/users/users-page";
import { requireRole } from "@/lib/auth/authorization";
export default async function Page() {
  await requireRole("admin");
  return <UsersPage />;
}
