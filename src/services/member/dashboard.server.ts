import "server-only";
import { authorizeRole } from "@/lib/auth/authorization";
import { serverHttp } from "@/lib/http/server-client";
import { privateJson, routeError } from "@/lib/http/route-response";
import { requireResponseData } from "@/services/auth/auth.server";
import { apiResponseSchema } from "@/services/management/contracts";
import { memberDashboardSchema } from "@/features/member/dashboard/dashboard.contracts";
export async function memberDashboardRoute(request: Request) {
  try {
    await authorizeRole("member");
    const response = await (
      await serverHttp()
    ).get("/api/v1/dashboard/member", {
      signal: request.signal,
      schema: apiResponseSchema(memberDashboardSchema),
    });
    return privateJson(requireResponseData(response));
  } catch (error) {
    return routeError(error);
  }
}
