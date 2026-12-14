import { redirectAuthenticatedUser } from "@/lib/auth/authorization";
export const dynamic = "force-dynamic";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await redirectAuthenticatedUser();
  return children;
}
