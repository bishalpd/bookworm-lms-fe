import { HttpError } from "@/lib/http/http-error";
import type { QueryScope } from "@/lib/query/query-keys";
export function requireMockUserAccess(scope: QueryScope) {
  if (scope.userId === null)
    throw new HttpError({
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Please sign in to continue.",
      fields: [],
    });
  if (scope.source !== "mock")
    throw new HttpError({
      status: 501,
      code: "ENDPOINT_UNAVAILABLE",
      message: "Administrator Users APIs are not available yet.",
      fields: [],
    });
}
