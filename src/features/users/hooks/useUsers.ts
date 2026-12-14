"use client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import type { UserListFilters } from "../users.types";
import { requireMockUserAccess } from "./mock-user-access";
import { useQueryScope } from "@/providers/QueryProvider";
import { mockUsers } from "@/mocks/users";

/** Explicit development fixture list only; admin Users CRUD endpoints do not exist yet. */
export function useUsers(filters: UserListFilters = {}) {
  const scope = useQueryScope();
  return useQuery({
    queryKey: queryKeys.users.list(scope, filters),
    queryFn: ({ signal }) => {
      requireMockUserAccess(scope);
      return mockUsers.list(filters, signal);
    },
    enabled: scope.userId !== null && scope.source === "mock",
    meta: { accountId: scope.userId, source: scope.source },
    placeholderData: (previous, query) =>
      query?.meta?.accountId === scope.userId &&
      query?.meta?.source === scope.source
        ? previous
        : undefined,
    retry: false,
  });
}
