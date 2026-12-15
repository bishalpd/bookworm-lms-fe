import { Dashboard } from "@/features/dashboard/dashboard";
import { requireRole } from "@/lib/auth/authorization";
export default async function Page() {
  await requireRole("admin");
  if (
    process.env.BOOKWORM_DATA_MODE !== "mock" ||
    process.env.NODE_ENV === "production"
  )
    return (
      <section className="mode-required">
        <h1>Administrator APIs unavailable</h1>
        <p>This module requires backend APIs that are not implemented yet.</p>
      </section>
    );
  return <Dashboard />;
}
