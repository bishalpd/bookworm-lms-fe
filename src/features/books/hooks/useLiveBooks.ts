"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useQueryScope } from "@/providers/QueryProvider";
import { queryKeys } from "@/lib/query/query-keys";
import { booksApi } from "@/services/books/books.api";
import type { BookCatalogInput, CatalogBook } from "../books.contracts";
export function useLiveBooks(search: string, page: number, pageSize: number) {
  const scope = useQueryScope();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.books.list(scope, { search, page, pageSize }),
    queryFn: ({ signal }) => booksApi.list(search, signal, page, pageSize),
    enabled: scope.userId !== null && scope.source === "live",
    meta: { accountId: scope.userId, source: scope.source },
  });
  const mutation = useMutation({
    mutationKey: queryKeys.books.mutation(scope, "update"),
    meta: { accountId: scope.userId },
    mutationFn: async (
      operation:
        | { kind: "save"; input: BookCatalogInput; id?: number }
        | { kind: "delete"; id: number },
    ): Promise<CatalogBook[]> => {
      if (operation.kind === "delete") await booksApi.remove(operation.id);
      else await booksApi.save(operation.input, operation.id);
      return [];
    },
    onSuccess: async (_, operation) => {
      if (operation.id)
        client.removeQueries({
          queryKey: queryKeys.books.detail(scope, operation.id),
        });
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.books.lists(scope) }),
        client.invalidateQueries({
          queryKey: queryKeys.dashboard.statistics(scope),
        }),
      ]);
    },
  });
  return {
    query: { ...query, data: query.data?.items },
    mutation,
    pageInfo: query.data,
  };
}
