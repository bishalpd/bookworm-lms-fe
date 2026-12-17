import { inventoryReadRoute } from "@/services/member/inventory.server";
export const GET = (request: Request) =>
  inventoryReadRoute(request, "categories");
