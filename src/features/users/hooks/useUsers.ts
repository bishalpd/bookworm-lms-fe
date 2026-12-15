"use client";
import { usersApi } from "@/services/users/users.api";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import type { UserListFilters } from "../users.types";
import { requireMockUserAccess } from "./mock-user-access";
import { useQueryScope } from "@/providers/QueryProvider";
import { mockUsers } from "@/mocks/users";

/** Live server search with explicit development fixtures when mock mode is selected. */
export function useUsers(filters: UserListFilters = {}) {
  const scope = useQueryScope();
  const query = useQuery({
    queryKey: queryKeys.users.list(scope, filters),
    queryFn: async ({ signal }) => {
      if (scope.source === "live")
        return usersApi.list(
          filters.search,
          signal,
          filters.page,
          filters.pageSize,
        );
      requireMockUserAccess(scope);
      const items = await mockUsers.list(
        { ...filters, page: undefined, pageSize: undefined },
        signal,
      );
      return {
        items,
        total: items.length,
        page: 1,
        page_size: items.length,
        total_pages: 1,
      };
    },
    enabled: scope.userId !== null,
    meta: { accountId: scope.userId, source: scope.source },
    placeholderData: (previous, query) =>
      query?.meta?.accountId === scope.userId &&
      query?.meta?.source === scope.source
        ? previous
        : undefined,
    retry: false,
  });
  return { ...query, data: query.data?.items, pageInfo: query.data };
}
