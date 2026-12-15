"use client";
import { usersApi } from "@/services/users/users.api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { useQueryScope } from "@/providers/QueryProvider";
import { mockUsers } from "@/mocks/users";
import type { UserInput } from "../users.types";
import { invalidateUserMutation } from "./users-invalidation";
import { requireMockUserAccess } from "./mock-user-access";
export function useCreateUser() {
  const scope = useQueryScope();
  const client = useQueryClient();
  return useMutation({
    mutationKey: queryKeys.users.mutation(scope, "create"),
    meta: { accountId: scope.userId },
    mutationFn: async (values: UserInput) => {
      if (scope.source === "live") return usersApi.create(values);
      requireMockUserAccess(scope);
      return mockUsers.save(values);
    },
    onSuccess: () => invalidateUserMutation(client, scope, "create"),
  });
}
