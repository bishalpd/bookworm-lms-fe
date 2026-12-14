import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth/authorization";
import { dashboardForRole } from "@/lib/auth/roles";
export const dynamic = "force-dynamic";
export default async function Home() {
  const user = await requireAuth();
  redirect(dashboardForRole(user.role.name) ?? "/access-denied");
}
