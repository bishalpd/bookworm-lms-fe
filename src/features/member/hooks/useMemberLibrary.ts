"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { useQueryScope } from "@/providers/QueryProvider";
import { requireMock } from "@/features/shared/use-mock-management";
import {
  acquireMockBooks,
  returnMockLoan,
  seedMemberLibrary,
} from "@/mocks/member-library";
import type { MemberLibrary } from "../member.types";
export function useMemberLibrary() {
  const scope = useQueryScope();
  const key = queryKeys.borrowings.detail(scope, "member-library");
  return useQuery({
    queryKey: key,
    queryFn: ({ signal }) => {
      requireMock(scope.source, scope.userId);
      signal.throwIfAborted();
      return seedMemberLibrary(scope.userId!);
    },
    enabled: scope.source === "mock" && scope.userId !== null,
    staleTime: Infinity,
    meta: { accountId: scope.userId, source: scope.source },
    retry: false,
  });
}
export function useMemberLibraryMutation(operation: "acquire" | "return") {
  const scope = useQueryScope();
  const client = useQueryClient();
  const key = queryKeys.borrowings.detail(scope, "member-library");
  return useMutation({
    mutationKey: queryKeys.borrowings.mutation(
      scope,
      operation === "acquire" ? "create" : "update",
    ),
    mutationFn: async (input: { ids: number[] } | { loanId: number }) => {
      requireMock(scope.source, scope.userId);
      const state =
        client.getQueryData<MemberLibrary>(key) ??
        seedMemberLibrary(scope.userId!);
      const timestamp = new Date().toISOString();
      const next =
        "ids" in input && operation === "acquire"
          ? acquireMockBooks(state, scope.userId!, input.ids, timestamp)
          : "loanId" in input && operation === "return"
            ? returnMockLoan(state, scope.userId!, input.loanId, timestamp)
            : null;
      if (!next) throw new Error("Invalid preview operation.");
      // Synchronous cache commit is atomic within this browser, so a second mutation rechecks the latest availability.
      client.setQueryData(key, next);
      return next;
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({
          queryKey: queryKeys.borrowings.lists(scope),
        }),
        client.invalidateQueries({ queryKey: queryKeys.books.lists(scope) }),
        client.invalidateQueries({ queryKey: queryKeys.catalog.lists(scope) }),
        client.invalidateQueries({
          queryKey: queryKeys.dashboard.statistics(scope),
          exact: true,
        }),
      ]);
    },
    retry: false,
    meta: { accountId: scope.userId },
  });
}
