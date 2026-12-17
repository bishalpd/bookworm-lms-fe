"use client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { useQueryScope } from "@/providers/QueryProvider";
import { memberDashboardApi } from "@/services/member/dashboard.api";
export function useMemberDashboard() {
  const scope = useQueryScope();
  return useQuery({
    queryKey: queryKeys.dashboard.statistics(scope),
    queryFn: ({ signal }) => memberDashboardApi.get(signal),
    enabled: scope.source === "live" && scope.userId !== null,
    meta: { accountId: scope.userId, source: scope.source },
  });
}
