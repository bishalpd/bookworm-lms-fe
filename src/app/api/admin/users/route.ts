import { managementRoute } from "@/services/management/management.server";
export const GET = (request: Request) => managementRoute(request, "users");
export const POST = (request: Request) => managementRoute(request, "users");
