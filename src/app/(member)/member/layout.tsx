import { requireRole } from "@/lib/auth/authorization";
import { MemberShell } from "@/components/layout/member-shell";
import { HydrationBoundary } from "@tanstack/react-query";
import { QueryScopeProvider } from "@/providers/QueryProvider";
import { prefetchCurrentUser } from "@/lib/query/server";
export const dynamic = "force-dynamic";
export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("member");
  const state = await prefetchCurrentUser(user.id);
  const preview =
    process.env.BOOKWORM_DATA_MODE === "mock" &&
    process.env.NODE_ENV !== "production";
  return (
    <HydrationBoundary state={state}>
      <QueryScopeProvider userId={user.id} source={preview ? "mock" : "live"}>
        <MemberShell user={user} preview={preview}>
          {preview ? (
            children
          ) : (
            <section className="mode-required">
              <h1>Member APIs unavailable</h1>
              <p>
                Your session is verified. Library data requires backend APIs
                that are not implemented yet.
              </p>
            </section>
          )}
        </MemberShell>
      </QueryScopeProvider>
    </HydrationBoundary>
  );
}
