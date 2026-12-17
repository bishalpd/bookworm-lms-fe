import "server-only";
import { z } from "zod";
import { authorizeRole } from "@/lib/auth/authorization";
import { serverHttp } from "@/lib/http/server-client";
import { privateJson, routeError } from "@/lib/http/route-response";
import { requireResponseData } from "@/services/auth/auth.server";
import { apiResponseSchema } from "@/services/management/contracts";
import { adminDashboardSchema } from "@/features/dashboard/dashboard.contracts";
export async function adminDashboardRoute(request: Request) {
  try {
    await authorizeRole("admin");
    const url = new URL(request.url);
    const params = Object.fromEntries(
      ["overdue_limit", "admin_limit", "branch_limit"].map((key) => [
        key,
        z.coerce
          .number()
          .int()
          .min(1)
          .max(50)
          .parse(url.searchParams.get(key) ?? 5),
      ]),
    );
    const response = await (
      await serverHttp()
    ).get("/api/v1/dashboard/admin", {
      params,
      signal: request.signal,
      schema: apiResponseSchema(adminDashboardSchema),
    });
    return privateJson(requireResponseData(response));
  } catch (error) {
    return routeError(error);
  }
}
