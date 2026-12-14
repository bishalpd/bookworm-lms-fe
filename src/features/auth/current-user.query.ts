import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import type { APIResponse } from "@/types/api";
import type { CurrentUser } from "./auth.types";
export function currentUserOptions(
  userId: number | null,
  fetcher: (signal?: AbortSignal) => Promise<APIResponse<CurrentUser>>,
) {
  return queryOptions({
    queryKey: queryKeys.auth.currentUser(userId),
    queryFn: ({ signal }) => fetcher(signal),
    enabled: userId !== null,
    meta: { safeToDehydrate: true, accountId: userId },
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: true,
  });
}
