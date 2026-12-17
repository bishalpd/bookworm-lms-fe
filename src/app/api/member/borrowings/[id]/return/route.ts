import { catalogReturnRoute } from "@/services/member/catalog.server";
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return catalogReturnRoute(request, (await context.params).id);
}
