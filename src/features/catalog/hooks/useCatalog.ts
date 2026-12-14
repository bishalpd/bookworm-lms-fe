"use client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { useQueryScope } from "@/providers/QueryProvider";
import { requireMock } from "@/features/shared/use-mock-management";
import { seedLoans } from "@/mocks/library";
import type { CatalogTab } from "@/stores/app-store";
export function useCatalog(tab: CatalogTab, search: string) {
  const scope = useQueryScope();
  return useQuery({
    queryKey: queryKeys.catalog.list(scope, { search, filters: { tab } }),
    queryFn: ({ signal }) => {
      requireMock(scope.source, scope.userId);
      signal.throwIfAborted();
      return seedLoans().filter(
        (loan) =>
          (tab !== "overdue" || loan.status === "overdue") &&
          String(loan.id).includes(search.trim()),
      );
    },
    enabled: scope.source === "mock" && scope.userId !== null,
    meta: { accountId: scope.userId, source: scope.source },
    retry: false,
  });
}
