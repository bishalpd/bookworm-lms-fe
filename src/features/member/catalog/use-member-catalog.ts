"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useQueryScope } from "@/providers/QueryProvider";
import { queryKeys } from "@/lib/query/query-keys";
import { memberCatalogApi } from "@/services/member/catalog.api";
import type { CatalogTab, ReturnInput } from "./catalog.contracts";
export function useMemberCatalog(
  tab: CatalogTab,
  search: string,
  page: number,
  pageSize: number,
) {
  const scope = useQueryScope();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.borrowings.list(scope, {
      search,
      page,
      pageSize,
      filters: { tab },
    }),
    queryFn: ({ signal }) =>
      memberCatalogApi.list(tab, search, page, pageSize, signal),
    enabled: scope.source === "live" && scope.userId !== null,
    meta: { accountId: scope.userId, source: scope.source },
  });
  const mutation = useMutation({
    mutationKey: queryKeys.borrowings.mutation(scope, "update"),
    meta: { accountId: scope.userId },
    mutationFn: ({ id, input }: { id: number; input: ReturnInput }) =>
      memberCatalogApi.returnBooks(id, input),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({
          queryKey: queryKeys.borrowings.lists(scope),
        }),
        client.invalidateQueries({
          queryKey: queryKeys.borrowings.details(scope),
        }),
        client.invalidateQueries({ queryKey: queryKeys.books.lists(scope) }),
        client.invalidateQueries({ queryKey: queryKeys.catalog.lists(scope) }),
        client.invalidateQueries({
          queryKey: queryKeys.dashboard.statistics(scope),
        }),
      ]);
    },
    onError: () => {
      void client.invalidateQueries({
        queryKey: queryKeys.borrowings.lists(scope),
      });
    },
  });
  return { query, mutation };
}
