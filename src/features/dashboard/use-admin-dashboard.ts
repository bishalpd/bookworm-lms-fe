"use client";
import { useQuery } from "@tanstack/react-query";
import { useQueryScope } from "@/providers/QueryProvider";
import { queryKeys } from "@/lib/query/query-keys";
import { adminDashboardApi } from "@/services/dashboard/dashboard.api";
export function useAdminDashboard() {
  const scope = useQueryScope();
  return useQuery({
    queryKey: queryKeys.dashboard.statistics(scope),
    queryFn: ({ signal }) => adminDashboardApi.get(signal),
    enabled: scope.source === "live" && scope.userId !== null,
    meta: { accountId: scope.userId, source: scope.source },
  });
}
