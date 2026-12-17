import "server-only";
import { z } from "zod";
import { authorizeRole } from "@/lib/auth/authorization";
import { serverHttp } from "@/lib/http/server-client";
import { HttpError } from "@/lib/http/http-error";
import { privateJson, routeError } from "@/lib/http/route-response";
import { requireResponseData } from "@/services/auth/auth.server";
import { apiResponseSchema, pageSchema } from "@/services/management/contracts";
import {
  borrowingSchema,
  type Borrowing,
} from "@/features/member/inventory/inventory.contracts";
import { returnInputSchema } from "@/features/member/catalog/catalog.contracts";
const idSchema = z.coerce.number().int().positive().max(2147483647);
function own(loan: Borrowing, memberId: number) {
  if (loan.member_id !== memberId)
    throw new HttpError({
      status: 404,
      code: "NOT_FOUND",
      message: "Borrowing not found.",
      fields: [],
    });
  return loan;
}
export async function catalogListRoute(request: Request) {
  try {
    const user = await authorizeRole("member");
    const url = new URL(request.url);
    const tab = z
      .enum(["borrowed", "returned"])
      .parse(url.searchParams.get("tab") ?? "borrowed");
    const page = idSchema.parse(url.searchParams.get("page") ?? 1);
    const pageSize = z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .parse(url.searchParams.get("page_size") ?? 10);
    const search = z
      .string()
      .trim()
      .max(100)
      .parse(url.searchParams.get("search") ?? "");
    const http = await serverHttp();
    if (search) {
      if (!/^[0-9]+$/.test(search))
        throw new HttpError({
          status: 422,
          code: "VALIDATION_ERROR",
          message: "Enter a numeric borrowing ID.",
          fields: [],
        });
      const id = idSchema.parse(search);
      let loan: Borrowing | undefined;
      try {
        loan = own(
          requireResponseData(
            await http.get(`/api/v1/borrowings/${id}`, {
              signal: request.signal,
              schema: apiResponseSchema(borrowingSchema),
            }),
          ),
          user.id,
        );
      } catch (error) {
        if (!(error instanceof HttpError) || error.status !== 404) throw error;
      }
      const matches =
        loan &&
        (tab === "borrowed"
          ? loan.outstanding_books > 0
          : loan.returned_books > 0);
      return privateJson({
        items: matches && page === 1 ? [loan] : [],
        total: matches ? 1 : 0,
        page,
        page_size: pageSize,
        total_pages: matches ? 1 : 0,
      });
    }
    const result = requireResponseData(
      await http.get("/api/v1/borrowings/me", {
        params: {
          page,
          page_size: pageSize,
          outstanding_only: tab === "borrowed",
          has_returns: tab === "returned",
        },
        signal: request.signal,
        schema: apiResponseSchema(pageSchema(borrowingSchema)),
      }),
    );
    result.items.forEach((loan) => own(loan, user.id));
    return privateJson(result);
  } catch (error) {
    return routeError(error);
  }
}
export async function catalogDetailRoute(request: Request, rawId: string) {
  try {
    const user = await authorizeRole("member");
    const id = idSchema.parse(rawId);
    return privateJson(
      own(
        requireResponseData(
          await (
            await serverHttp()
          ).get(`/api/v1/borrowings/${id}`, {
            signal: request.signal,
            schema: apiResponseSchema(borrowingSchema),
          }),
        ),
        user.id,
      ),
    );
  } catch (error) {
    return routeError(error);
  }
}
export async function catalogReturnRoute(request: Request, rawId: string) {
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
    const id = idSchema.parse(rawId);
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
    const input = returnInputSchema.parse(body);
    const http = await serverHttp();
    const before = own(
      requireResponseData(
        await http.get(`/api/v1/borrowings/${id}`, {
          schema: apiResponseSchema(borrowingSchema),
        }),
      ),
      user.id,
    );
    if (
      input.item_ids.some(
        (itemId) =>
          !before.items.some(
            (item) => item.id === itemId && item.status === "borrowed",
          ),
      )
    )
      throw new HttpError({
        status: 409,
        code: "RETURN_CONFLICT",
        message:
          "Some selected books are no longer eligible for return. Reopen the record to refresh it.",
        fields: [],
      });
    const result = own(
      requireResponseData(
        await http.post(`/api/v1/borrowings/${id}/return`, input, {
          schema: apiResponseSchema(borrowingSchema),
        }),
      ),
      user.id,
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
