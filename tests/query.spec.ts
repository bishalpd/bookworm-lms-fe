import { expect, test } from "@playwright/test";
import { dehydrate, hydrate } from "@tanstack/react-query";
import {
  createQueryClient,
  retryQuery,
  clearOtherAccountData,
} from "../src/lib/query/query-client";
import { queryKeys, type QueryScope } from "../src/lib/query/query-keys";
import { currentUserOptions } from "../src/features/auth/current-user.query";
import { HttpError } from "../src/lib/http/http-error";
import { invalidateUserMutation } from "../src/features/users/hooks/users-invalidation";
import { requireMockUserAccess } from "../src/features/users/hooks/mock-user-access";
import { mockUsers } from "../src/mocks/users";
import { fixtureToken } from "./fixtures/tokens";
const scope: QueryScope = { userId: 1, source: "mock" };
function failure(status: number, code = `HTTP_${status}`) {
  return new HttpError({
    status,
    code,
    message: "Fictional request failure",
    fields: [],
  });
}

test("keys distinguish accounts, sources, pagination, sorting, search and filters", () => {
  for (const moduleKey of Object.values(queryKeys)) {
    expect(moduleKey.list(scope, { page: 1 })).not.toEqual(
      moduleKey.list(scope, { page: 2 }),
    );
    expect(moduleKey.list(scope, { search: "one" })).not.toEqual(
      moduleKey.list(scope, { search: "two" }),
    );
    expect(
      moduleKey.list(scope, { sortBy: "name", sortOrder: "asc" }),
    ).not.toEqual(moduleKey.list(scope, { sortBy: "name", sortOrder: "desc" }));
    expect(
      moduleKey.list(scope, { filters: { language: "English" } }),
    ).not.toEqual(moduleKey.list(scope, { filters: { language: "French" } }));
    expect(moduleKey.detail(scope, 1)).not.toEqual(
      moduleKey.detail({ ...scope, userId: 2 }, 1),
    );
    expect(moduleKey.list(scope)).not.toEqual(
      moduleKey.list({ ...scope, source: "live" }),
    );
  }
});

test("query defaults never retry authorization/validation errors and mutations execute once", async () => {
  for (const status of [400, 401, 403, 404, 409, 422, 499])
    expect(retryQuery(0, failure(status))).toBe(false);
  expect(retryQuery(0, failure(503))).toBe(true);
  expect(retryQuery(1, failure(503))).toBe(false);
  expect(retryQuery(0, failure(502, "INVALID_RESPONSE"))).toBe(false);
  const client = createQueryClient();
  try {
    let deniedCalls = 0;
    await expect(
      client.fetchQuery({
        queryKey: queryKeys.auth.currentUser(1),
        queryFn: async () => {
          deniedCalls++;
          throw failure(401);
        },
        retryDelay: 0,
      }),
    ).rejects.toMatchObject({ status: 401 });
    expect(deniedCalls).toBe(1);
    let transientCalls = 0;
    expect(
      await client.fetchQuery({
        queryKey: queryKeys.books.list({ userId: 1, source: "live" }),
        queryFn: async () => {
          if (++transientCalls === 1) throw failure(503);
          return "recovered";
        },
        retryDelay: 0,
      }),
    ).toBe("recovered");
    expect(transientCalls).toBe(2);
    let mutationCalls = 0;
    const mutation = client.getMutationCache().build(client, {
      mutationKey: queryKeys.users.mutation(scope, "create"),
      mutationFn: async () => {
        mutationCalls++;
        throw failure(503);
      },
    });
    await expect(mutation.execute(undefined)).rejects.toMatchObject({
      status: 503,
    });
    expect(mutationCalls).toBe(1);
  } finally {
    client.clear();
  }
});

test("SSR clients are isolated and only explicitly safe successful queries hydrate", async () => {
  const server = createQueryClient();
  const other = createQueryClient();
  const profile = {
    success: true,
    status_code: 200,
    message: "OK",
    data: { id: 1, name: "Fictional Reader", role: { id: 2, name: "member" } },
  };
  try {
    await server.prefetchQuery(currentUserOptions(1, async () => profile));
    server.setQueryData(queryKeys.users.detail(scope, 1), {
      password: "must-not-serialize",
      access_token: "must-not-serialize",
    });
    const mutation = server.getMutationCache().build(server, {
      mutationKey: queryKeys.users.mutation(scope, "create"),
      mutationFn: async (input: { password: string }) => input,
    });
    mutation.state.status = "pending";
    mutation.state.isPaused = true;
    mutation.state.variables = { password: "must-not-serialize" };
    expect(other.getQueryData(queryKeys.auth.currentUser(1))).toBeUndefined();
    const state = dehydrate(server);
    expect(state.queries).toHaveLength(1);
    expect(state.mutations).toHaveLength(0);
    expect(JSON.stringify(state)).not.toContain("must-not-serialize");
    hydrate(other, state);
    expect(other.getQueryData(queryKeys.auth.currentUser(1))).toEqual(profile);
  } finally {
    server.clear();
    other.clear();
  }
});

test("mutation invalidation is targeted and account switching removes only old private caches", async () => {
  const client = createQueryClient();
  const otherScope = { ...scope, userId: 2 };
  const list = queryKeys.users.list(scope, { search: "reader" });
  const detail = queryKeys.users.detail(scope, 1);
  const unrelated = queryKeys.books.list(scope);
  const other = queryKeys.users.list(otherScope);
  const metrics = queryKeys.dashboard.statistics(scope);
  try {
    for (const key of [list, detail, unrelated, metrics]) {
      client.setQueryDefaults(key, { meta: { accountId: 1 } });
      client.setQueryData(key, []);
    }
    client.setQueryDefaults(other, { meta: { accountId: 2 } });
    client.setQueryData(other, []);
    await invalidateUserMutation(client, scope, "update", 1);
    expect(client.getQueryState(list)?.isInvalidated).toBe(true);
    expect(client.getQueryState(detail)?.isInvalidated).toBe(true);
    expect(client.getQueryState(metrics)?.isInvalidated).toBe(true);
    expect(client.getQueryState(unrelated)?.isInvalidated).toBe(false);
    expect(client.getQueryState(other)?.isInvalidated).toBe(false);
    await invalidateUserMutation(client, scope, "delete", 1);
    expect(client.getQueryData(detail)).toBeUndefined();
    clearOtherAccountData(client, 2);
    expect(client.getQueryData(list)).toBeUndefined();
    expect(client.getQueryData(other)).toEqual([]);
  } finally {
    client.clear();
  }
});

test("mock Users filters are bounded, cancellable and never available as a live fallback", async () => {
  const rows = await mockUsers.list({ search: "Jamie" });
  expect(rows.map((row) => row.name)).toEqual(["Jamie Parker"]);
  const page = await mockUsers.list({
    sortBy: "id",
    sortOrder: "desc",
    page: 2,
    pageSize: 2,
  });
  expect(page.map((row) => row.id)).toEqual([10, 9]);
  expect(
    (await mockUsers.list({ filters: { username: "jamie_parker" } })).map(
      (row) => row.id,
    ),
  ).toEqual([1]);
  const abort = new AbortController();
  abort.abort();
  await expect(mockUsers.list({}, abort.signal)).rejects.toMatchObject({
    name: "AbortError",
  });
  expect(() => requireMockUserAccess({ userId: 1, source: "live" })).toThrow(
    "not available",
  );
  expect(() => requireMockUserAccess({ userId: null, source: "mock" })).toThrow(
    "sign in",
  );
});

test("real current-user hydration makes one backend read and no duplicate browser request", async ({
  page,
  request,
}) => {
  const token = fixtureToken("member-reader");
  await page.context().addCookies([
    {
      name: "access_token",
      value: token,
      url: "http://127.0.0.1:3100",
      httpOnly: true,
    },
  ]);
  const before = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  const requests: string[] = [];
  page.on("request", (req) => {
    if (new URL(req.url()).pathname === "/api/auth/me")
      requests.push(req.url());
  });
  const response = await page.goto("/member/dashboard");
  await expect(page.locator(".clock strong")).toContainText(":");
  await expect(
    page.getByText("Fictional Reader", { exact: true }),
  ).toBeVisible();
  expect(requests).toEqual([]);
  const after = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  expect(after.currentUserReads - before.currentUserReads).toBe(1);
  const html = await response!.text();
  expect(html).toContain("safeToDehydrate");
  expect(html).not.toContain(token);
  expect(html).not.toContain("hashed_password");
});
