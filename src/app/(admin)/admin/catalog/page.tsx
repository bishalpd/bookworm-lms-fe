import { requireRole } from "@/lib/auth/authorization";
import { CatalogPage } from "@/features/catalog/catalog-page";
export default async function Page() {
  await requireRole("admin");
  return <CatalogPage />;
}
