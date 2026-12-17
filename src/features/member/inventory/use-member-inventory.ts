"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useQueryScope } from "@/providers/QueryProvider";
import { queryKeys } from "@/lib/query/query-keys";
import {
  memberInventoryApi,
  type InventoryFilters,
} from "@/services/member/inventory.api";
export function useMemberInventory(filters: InventoryFilters) {
  const scope = useQueryScope();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.books.list(scope, {
      search: filters.search,
      page: filters.page,
      pageSize: filters.pageSize,
      filters: {
        branchId: filters.branchId ?? null,
        categoryId: filters.categoryId ?? null,
      },
    }),
    queryFn: ({ signal }) => memberInventoryApi.list(filters, signal),
    enabled:
      scope.userId !== null &&
      scope.source === "live" &&
      filters.branchId !== undefined,
    meta: { accountId: scope.userId, source: scope.source },
  });
  const refresh = () =>
    client.invalidateQueries({ queryKey: queryKeys.books.lists(scope) });
  const mutation = useMutation({
    mutationKey: queryKeys.borrowings.mutation(scope, "create"),
    meta: { accountId: scope.userId },
    mutationFn: memberInventoryApi.acquire,
    onSuccess: async () => {
      await Promise.all([
        refresh(),
        client.invalidateQueries({
          queryKey: queryKeys.borrowings.lists(scope),
        }),
        client.invalidateQueries({
          queryKey: queryKeys.borrowings.details(scope),
        }),
        client.invalidateQueries({ queryKey: queryKeys.catalog.lists(scope) }),
        client.invalidateQueries({
          queryKey: queryKeys.dashboard.statistics(scope),
        }),
      ]);
    },
    onError: () => {
      void refresh();
    },
  });
  return { query, mutation };
}
