import axios from "axios";
import { QueryClient } from "@tanstack/react-query";
import { HttpError, normalizeHttpError } from "@/lib/http/http-error";

export function retryQuery(failureCount: number, error: unknown): boolean {
  if (
    failureCount >= 1 ||
    (!(error instanceof HttpError) && !axios.isAxiosError(error))
  )
    return false;
  const normalized = normalizeHttpError(error);
  if (normalized.code === "INVALID_RESPONSE" || normalized.code === "CANCELED")
    return false;
  return [408, 429, 500, 502, 503, 504].includes(normalized.status);
}
/** Factory only: never keep a server QueryClient in module-global state. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        // No server timers retain request-local caches; browser inactive queries expire after five minutes.
        gcTime: typeof window === "undefined" ? Infinity : 5 * 60_000,
        retry: retryQuery,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10_000),
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: { retry: false, gcTime: 0, networkMode: "always" },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          query.state.status === "success" &&
          query.meta?.safeToDehydrate === true,
        shouldDehydrateMutation: () => false,
      },
    },
  });
}
export function clearOtherAccountData(client: QueryClient, userId: number) {
  client.removeQueries({
    predicate: (query) =>
      query.meta?.accountId !== undefined && query.meta.accountId !== userId,
  });
  for (const mutation of client.getMutationCache().getAll())
    if (
      mutation.options.meta?.accountId !== undefined &&
      mutation.options.meta.accountId !== userId
    )
      client.getMutationCache().remove(mutation);
}
