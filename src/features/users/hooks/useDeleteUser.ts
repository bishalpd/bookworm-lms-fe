"use client";
import { usersApi } from "@/services/users/users.api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { useQueryScope } from "@/providers/QueryProvider";
import { mockUsers } from "@/mocks/users";
import { invalidateUserMutation } from "./users-invalidation";
import { requireMockUserAccess } from "./mock-user-access";
export function useDeleteUser() {
  const scope = useQueryScope();
  const client = useQueryClient();
  return useMutation({
    mutationKey: queryKeys.users.mutation(scope, "delete"),
    meta: { accountId: scope.userId },
    mutationFn: async (id: number) => {
      if (scope.source === "live") return usersApi.remove(id);
      requireMockUserAccess(scope);
      return mockUsers.remove(id);
    },
    onSuccess: (_, id) => invalidateUserMutation(client, scope, "delete", id),
  });
}
