import { managementRoute } from "@/services/management/management.server";
export const GET = (request: Request) => managementRoute(request, "books");
export const POST = (request: Request) => managementRoute(request, "books");
