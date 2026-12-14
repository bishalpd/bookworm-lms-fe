import type { QueryClient } from "@tanstack/react-query";
import { queryKeys, type QueryScope } from "@/lib/query/query-keys";
export async function invalidateUserMutation(
  client: QueryClient,
  scope: QueryScope,
  operation: "create" | "update" | "delete",
  id?: number,
) {
  const refreshes = [
    client.invalidateQueries({ queryKey: queryKeys.users.lists(scope) }),
    client.invalidateQueries({
      queryKey: queryKeys.dashboard.statistics(scope),
    }),
  ];
  if (id !== undefined) {
    if (operation === "delete")
      client.removeQueries({
        queryKey: queryKeys.users.detail(scope, id),
        exact: true,
      });
    else
      refreshes.push(
        client.invalidateQueries({
          queryKey: queryKeys.users.detail(scope, id),
          exact: true,
        }),
      );
  }
  await Promise.all(refreshes);
}
