"use client";
import { useQuery } from "@tanstack/react-query";
import { catalogApi } from "@/services/catalog/catalog.api";
import { useQueryScope } from "@/providers/QueryProvider";
import { queryKeys } from "@/lib/query/query-keys";
import type { CatalogTab } from "@/stores/app-store";
export function useLiveCatalog(
  tab: CatalogTab,
  search: string,
  page: number,
  pageSize: number,
) {
  const scope = useQueryScope();
  return useQuery({
    queryKey: queryKeys.catalog.list(scope, {
      search,
      page,
      pageSize,
      filters: { tab },
    }),
    queryFn: ({ signal }) =>
      catalogApi.list(tab, search, page, pageSize, signal),
    enabled: scope.source === "live" && scope.userId !== null,
    meta: { accountId: scope.userId, source: scope.source },
  });
}
