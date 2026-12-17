import {
  bookBodySchema,
  bookDetailSchema,
  bookListSchema,
  lookupSchema,
} from "@/features/books/books.contracts";
import "server-only";
import { z } from "zod";
import { serverHttp } from "@/lib/http/server-client";
import { authorizeRole } from "@/lib/auth/authorization";
import { HttpError } from "@/lib/http/http-error";
import { privateJson, routeError } from "@/lib/http/route-response";
import { requireResponseData } from "@/services/auth/auth.server";
import {
  createUserSchema,
  updateUserSchema,
} from "@/features/users/users.schemas";
import {
  apiResponseSchema,
  pageSchema,
  userDetailSchema,
  branchResponseSchema,
  branchBodySchema,
} from "./contracts";
import { userResponseSchema } from "@/features/auth/auth.schema";
export async function managementRoute(
  request: Request,
  module: "users" | "branches" | "books" | "authors" | "categories",
  rawId?: string,
) {
  try {
    const method = request.method;
    const lookup = module === "authors" || module === "categories";
    if (
      method !== "GET" &&
      (request.headers.get("origin") !==
        `${new URL(request.url).protocol}//${request.headers.get("host")}` ||
        request.headers.get("sec-fetch-site") === "cross-site")
    )
      throw new HttpError({
        status: 403,
        code: "INVALID_ORIGIN",
        message: "Request origin is not allowed.",
        fields: [],
      });
    await authorizeRole("admin");
    const id =
      rawId === undefined
        ? undefined
        : z.coerce.number().int().positive().max(2147483647).parse(rawId);
    const http = await serverHttp();
    const path = `/api/v1/${module}${id === undefined ? "" : `/${id}`}`;
    const detail =
      module === "users"
        ? userDetailSchema
        : module === "books"
          ? bookDetailSchema
          : lookup
            ? lookupSchema
            : branchResponseSchema;
    if (method === "GET" && id === undefined) {
      const search = z
        .string()
        .max(module === "books" ? 255 : 100)
        .parse(new URL(request.url).searchParams.get("search") ?? "");
      const params = {
        search,
        page: z.coerce
          .number()
          .int()
          .min(1)
          .parse(new URL(request.url).searchParams.get("page") ?? 1),
        page_size: z.coerce
          .number()
          .int()
          .min(1)
          .max(100)
          .parse(new URL(request.url).searchParams.get("page_size") ?? 10),
        sort_by: "id",
        sort_order: "asc",
        is_active: true,
      };
      const schema = apiResponseSchema(
        pageSchema(
          module === "users"
            ? userResponseSchema
            : module === "books"
              ? bookListSchema
              : lookup
                ? lookupSchema
                : branchResponseSchema,
        ),
      );
      const first = requireResponseData(
        await http.get(path, { params, schema, signal: request.signal }),
      );
      return privateJson(first);
    }
    if (method === "GET")
      return privateJson(
        requireResponseData(
          await http.get(path, {
            schema: apiResponseSchema(detail),
            signal: request.signal,
          }),
        ),
      );
    if (method === "DELETE") {
      await http.delete(path, undefined, {
        schema: apiResponseSchema(z.null()),
        signal: request.signal,
      });
      return privateJson(null);
    }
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
    const input =
      module === "users"
        ? (method === "POST"
            ? createUserSchema.strict()
            : updateUserSchema.strict()
          ).parse(body)
        : module === "books"
          ? bookBodySchema.parse(body)
          : branchBodySchema.parse(body);
    const options = {
      schema: apiResponseSchema(detail),
      signal: request.signal,
    };
    const response =
      method === "POST"
        ? await http.post(path, input, options)
        : await http.patch(path, input, options);
    return privateJson(
      requireResponseData(response),
      method === "POST" ? 201 : 200,
    );
  } catch (error) {
    return routeError(error);
  }
}
