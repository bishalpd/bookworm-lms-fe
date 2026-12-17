import "server-only";
import { z } from "zod";
import { authorizeRole } from "@/lib/auth/authorization";
import { serverHttp } from "@/lib/http/server-client";
import { privateJson, routeError } from "@/lib/http/route-response";
import { HttpError } from "@/lib/http/http-error";
import { requireResponseData } from "@/services/auth/auth.server";
import { apiResponseSchema, pageSchema } from "@/services/management/contracts";
import { borrowingSchema } from "@/features/member/inventory/inventory.contracts";
export async function adminCatalogListRoute(request: Request) {
  try {
    await authorizeRole("admin");
    const url = new URL(request.url);
    const tab = z
      .enum(["borrowed", "overdue"])
      .parse(url.searchParams.get("tab") ?? "borrowed");
    const search = z
      .string()
      .trim()
      .max(100)
      .parse(url.searchParams.get("search") ?? "");
    const page = z.coerce
      .number()
      .int()
      .positive()
      .max(2147483647)
      .parse(url.searchParams.get("page") ?? 1);
    const page_size = z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .parse(url.searchParams.get("page_size") ?? 10);
    const dedicatedOverdue = tab === "overdue" && !search;
    const response = await (
      await serverHttp()
    ).get(
      dedicatedOverdue ? "/api/v1/borrowings/overdue" : "/api/v1/borrowings",
      {
        params: {
          page,
          page_size,
          ...(!dedicatedOverdue
            ? { search: search || undefined, overdue_only: tab === "overdue" }
            : {}),
        },
        signal: request.signal,
        schema: apiResponseSchema(pageSchema(borrowingSchema)),
      },
    );
    return privateJson(requireResponseData(response));
  } catch (error) {
    return routeError(error);
  }
}
export async function adminCatalogDetailRoute(request: Request, rawId: string) {
  try {
    await authorizeRole("admin");
    const id = z.coerce.number().int().positive().max(2147483647).parse(rawId);
    const result = requireResponseData(
      await (
        await serverHttp()
      ).get(`/api/v1/borrowings/${id}`, {
        signal: request.signal,
        schema: apiResponseSchema(borrowingSchema),
      }),
    );
    if (result.id !== id)
      throw new HttpError({
        status: 502,
        code: "INVALID_RESPONSE",
        message: "The service returned an unexpected response.",
        fields: [],
      });
    return privateJson(result);
  } catch (error) {
    return routeError(error);
  }
}
