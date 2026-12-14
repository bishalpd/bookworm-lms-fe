"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { useQueryScope } from "@/providers/QueryProvider";
import { HttpError } from "@/lib/http/http-error";
export function requireMock(source: string, userId: number | null) {
  if (source !== "mock" || userId === null)
    throw new HttpError({
      status: 501,
      code: "API_UNAVAILABLE",
      message: "This module is available only in the development mock preview.",
      fields: [],
    });
}
// Mock records live in the account-scoped QueryClient, never a shared server singleton.
export function useMockManagement<T extends { id: number }, Input>(
  moduleName: "books" | "branches",
  seed: () => T[],
  create: (input: Input, id: number, previous?: T) => T,
) {
  const scope = useQueryScope();
  const client = useQueryClient();
  const keys = queryKeys[moduleName];
  const key = keys.list(scope);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => {
      requireMock(scope.source, scope.userId);
      signal.throwIfAborted();
      return seed();
    },
    enabled: scope.source === "mock" && scope.userId !== null,
    staleTime: Infinity,
    meta: { accountId: scope.userId, source: scope.source },
    retry: false,
  });
  const mutation = useMutation({
    mutationKey: keys.mutation(scope, "update"),
    mutationFn: async (
      operation:
        | { kind: "save"; input: Input; id?: number }
        | { kind: "delete"; id: number },
    ) => {
      requireMock(scope.source, scope.userId);
      const rows = client.getQueryData<T[]>(key) ?? [];
      if (operation.kind === "delete")
        return rows.filter((row) => row.id !== operation.id);
      const id = operation.id ?? Math.max(0, ...rows.map((row) => row.id)) + 1;
      const record = create(
        operation.input,
        id,
        rows.find((row) => row.id === id),
      );
      return operation.id
        ? rows.map((row) => (row.id === id ? record : row))
        : [...rows, record];
    },
    onSuccess: async (rows, operation) => {
      client.setQueryData(key, rows);
      if (operation.id)
        client.removeQueries({
          queryKey: keys.detail(scope, operation.id),
          exact: true,
        });
      await client.invalidateQueries({
        queryKey: queryKeys.dashboard.statistics(scope),
        exact: true,
      });
    },
    retry: false,
    meta: { accountId: scope.userId },
  });
  return { query, mutation };
}
