export interface QueryScope {
  readonly userId: number | null;
  readonly source: "live" | "mock";
}
export interface ListFilters {
  readonly page?: number;
  readonly pageSize?: number;
  readonly search?: string;
  readonly sortBy?: string;
  readonly sortOrder?: "asc" | "desc";
  readonly filters?: Readonly<Record<string, string | number | boolean | null>>;
}
function moduleKeys<const Name extends string>(name: Name) {
  return {
    all: [name] as const,
    lists: (scope: QueryScope) => [name, scope, "lists"] as const,
    list: (scope: QueryScope, filters: ListFilters = {}) =>
      [name, scope, "lists", filters] as const,
    details: (scope: QueryScope) => [name, scope, "details"] as const,
    detail: (scope: QueryScope, id: string | number | null) =>
      [name, scope, "details", id] as const,
    mutation: (scope: QueryScope, operation: "create" | "update" | "delete") =>
      [name, scope, "mutations", operation] as const,
  };
}
const auth = moduleKeys("auth");
const dashboard = moduleKeys("dashboard");
export const queryKeys = {
  auth: {
    ...auth,
    currentUser: (userId: number | null) =>
      auth.detail({ userId, source: "live" }, "me"),
  },
  users: moduleKeys("users"),
  books: moduleKeys("books"),
  branches: moduleKeys("branches"),
  catalog: moduleKeys("catalog"),
  borrowings: moduleKeys("borrowings"),
  dashboard: {
    ...dashboard,
    statistics: (scope: QueryScope) => dashboard.detail(scope, "statistics"),
  },
};
