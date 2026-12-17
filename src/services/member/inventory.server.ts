import "server-only";
import { z } from "zod";
import { authorizeRole } from "@/lib/auth/authorization";
import { serverHttp } from "@/lib/http/server-client";
import { HttpError } from "@/lib/http/http-error";
import { privateJson, routeError } from "@/lib/http/route-response";
import { requireResponseData } from "@/services/auth/auth.server";
import { apiResponseSchema, pageSchema } from "@/services/management/contracts";
import { bookListSchema, lookupSchema } from "@/features/books/books.contracts";
import {
  acquireInputSchema,
  borrowingSchema,
} from "@/features/member/inventory/inventory.contracts";
const branchSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  contact_no: z.string(),
  location: z.string(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});
const positive = z.coerce.number().int().positive().max(2147483647);
export async function inventoryReadRoute(
  request: Request,
  resource: "books" | "branches" | "categories",
) {
  try {
    await authorizeRole("member");
    const url = new URL(request.url);
    const params = {
      search: z
        .string()
        .max(resource === "books" ? 255 : 100)
        .parse(url.searchParams.get("search") ?? ""),
      page: positive.parse(url.searchParams.get("page") ?? 1),
      page_size: z.coerce
        .number()
        .int()
        .min(1)
        .max(100)
        .parse(url.searchParams.get("page_size") ?? 10),
      is_active: true,
      sort_by: "id",
      sort_order: "asc",
    };
    const http = await serverHttp();
    if (resource === "books") {
      const branch_id = positive.parse(url.searchParams.get("branch_id"));
      const category_id = url.searchParams.has("category_id")
        ? positive.parse(url.searchParams.get("category_id"))
        : undefined;
      return privateJson(
        requireResponseData(
          await http.get("/api/v1/books", {
            params: {
              ...params,
              branch_id,
              category_id,
              available_only: false,
            },
            signal: request.signal,
            schema: apiResponseSchema(pageSchema(bookListSchema)),
          }),
        ),
      );
    }
    return privateJson(
      requireResponseData(
        await http.get(`/api/v1/${resource}`, {
          params,
          signal: request.signal,
          schema: apiResponseSchema(
            pageSchema(resource === "branches" ? branchSchema : lookupSchema),
          ),
        }),
      ),
    );
  } catch (error) {
    return routeError(error);
  }
}
export async function acquireRoute(request: Request) {
  try {
    if (
      request.headers.get("origin") !==
        `${new URL(request.url).protocol}//${request.headers.get("host")}` ||
      request.headers.get("sec-fetch-site") === "cross-site"
    )
      throw new HttpError({
        status: 403,
        code: "INVALID_ORIGIN",
        message: "Request origin is not allowed.",
        fields: [],
      });
    const user = await authorizeRole("member");
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new HttpError({
        status: 400,
        code: "INVALID_JSON",
        message: "Invalid JSON request.",
        fields: [],
      });
    }
    const input = acquireInputSchema.parse(body);
    const result = requireResponseData(
      await (
        await serverHttp()
      ).post("/api/v1/borrowings", input, {
        schema: apiResponseSchema(borrowingSchema),
      }),
    );
    if (result.member_id !== user.id || result.branch_id !== input.branch_id)
      throw new HttpError({
        status: 502,
        code: "INVALID_RESPONSE",
        message: "The service returned an unexpected response.",
        fields: [],
      });
    return privateJson(result, 201);
  } catch (error) {
    return routeError(error);
  }
}
