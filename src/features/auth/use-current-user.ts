"use client";
import { useQuery } from "@tanstack/react-query";
import { browserHttp } from "@/lib/http/browser-client";
import { authBff } from "@/services/auth/auth.api";
import { apiResponseSchema, currentUserSchema } from "./auth.schema";
import type { APIResponse } from "@/types/api";
import type { CurrentUser } from "./auth.types";
import { currentUserOptions } from "./current-user.query";
import { useQueryScope } from "@/providers/QueryProvider";
export function useCurrentUser(initialData?: APIResponse<CurrentUser>) {
  const scope = useQueryScope();
  return useQuery({
    ...currentUserOptions(scope.userId, (signal) =>
      browserHttp.get(authBff.me, {
        signal,
        schema: apiResponseSchema(currentUserSchema),
      }),
    ),
    initialData,
  });
}
