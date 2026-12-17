import { adminCatalogDetailRoute } from "@/services/catalog/catalog.server";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return adminCatalogDetailRoute(request, (await context.params).id);
}
