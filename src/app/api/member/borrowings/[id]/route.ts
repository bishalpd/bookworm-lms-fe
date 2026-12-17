import { catalogDetailRoute } from "@/services/member/catalog.server";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return catalogDetailRoute(request, (await context.params).id);
}
