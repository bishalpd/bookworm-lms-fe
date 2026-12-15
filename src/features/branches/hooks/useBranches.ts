"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMockManagement } from "@/features/shared/use-mock-management";
import { seedBranches, savedBy } from "@/mocks/library";
import { useQueryScope } from "@/providers/QueryProvider";
import { queryKeys } from "@/lib/query/query-keys";
import { branchesApi } from "@/services/branches/branches.api";
import type { Branch, BranchInput } from "../branches.types";
export function useBranches(search = "", page = 1, pageSize = 10) {
  const scope = useQueryScope();
  const client = useQueryClient();
  const mock = useMockManagement<Branch, BranchInput>(
    "branches",
    seedBranches,
    (input, id) => ({ ...input, id, savedBy }),
  );
  const query = useQuery({
    queryKey: queryKeys.branches.list(scope, { search, page, pageSize }),
    queryFn: ({ signal }) => branchesApi.list(search, signal, page, pageSize),
    enabled: scope.source === "live" && scope.userId !== null,
    meta: { accountId: scope.userId, source: scope.source },
  });
  const mutation = useMutation({
    mutationKey: queryKeys.branches.mutation(scope, "update"),
    meta: { accountId: scope.userId },
    mutationFn: async (
      operation:
        | { kind: "save"; input: BranchInput; id?: number }
        | { kind: "delete"; id: number },
    ): Promise<Branch[]> => {
      if (operation.kind === "delete") await branchesApi.remove(operation.id);
      else await branchesApi.save(operation.input, operation.id);
      return [];
    },
    onSuccess: async (_, operation) => {
      if (operation.id)
        client.removeQueries({
          queryKey: queryKeys.branches.detail(scope, operation.id),
        });
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.branches.lists(scope) }),
        client.invalidateQueries({
          queryKey: queryKeys.dashboard.statistics(scope),
        }),
      ]);
    },
  });
  return scope.source === "mock"
    ? { ...mock, pageInfo: undefined }
    : {
        query: { ...query, data: query.data?.items },
        mutation,
        pageInfo: query.data,
      };
}
