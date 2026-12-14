import { AdminShell } from "@/components/layout/admin-shell";
import { requireRole } from "@/lib/auth/authorization";
import { HydrationBoundary } from "@tanstack/react-query";
import { QueryScopeProvider } from "@/providers/QueryProvider";
import { prefetchCurrentUser } from "@/lib/query/server";
export const dynamic = "force-dynamic";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("admin");
  const preview =
    process.env.BOOKWORM_DATA_MODE === "live" &&
    process.env.NODE_ENV !== "production";
  const state = await prefetchCurrentUser(user.id);
  return (
    <HydrationBoundary state={state}>
      <QueryScopeProvider userId={user.id} source={preview ? "mock" : "live"}>
        <AdminShell user={user} preview={preview}>
          {preview ? (
            children
          ) : (
            <section className="mode-required">
              <h1>Administrator APIs unavailable</h1>
              <p>
                Your session is verified. Live dashboard and User Management
                data require backend APIs that are not implemented yet.
              </p>
            </section>
          )}
        </AdminShell>
      </QueryScopeProvider>
    </HydrationBoundary>
  );
}
