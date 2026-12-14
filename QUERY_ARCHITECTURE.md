# TanStack Query infrastructure

Follow-up: mock Books/Branches CRUD and Catalog hooks are now implemented for the supplied screens. See [MOCK_LIBRARY.md](MOCK_LIBRARY.md) for their QueryClient ownership and the separate Zustand display/preference store. The live API gaps described below remain unchanged.

The frontend now has a shared query-client factory, provider, account-scoped keys, safe server hydration and feature hooks. It reuses the existing normalized HTTP clients and server authorization. Backend code/dependencies and the BookWorm visual design are unchanged.

## Verified scope and missing backend contracts

The actual FastAPI source and generated OpenAPI expose login, public registration, current user and own-password change, plus health endpoints. There are **no administrator Users list/detail/create/update/delete endpoints**, nor Books, Branches, Catalog, Borrowing or dashboard data endpoints. Public registration must not substitute for administrator creation, and `/auth/me` must not substitute for an arbitrary user lookup.

The working real-data example is `features/users/hooks/useUser.ts`: it reuses the current-user query and the existing same-origin GET `/api/auth/me`. That BFF independently verifies the cookie through the backend and exposes only safe id/name/role. This is an own-profile read, not administrator user-detail access. It is used by the shared header and hydrated from the direct server service.

`useUsers`, `useCreateUser`, `useUpdateUser` and `useDeleteUser` implement the existing **explicit development mock** User Management workflow. Live mode disables mock list fetching and rejects mock mutation/manual-refetch attempts instead of falling back to fake data. No backend URL, HTTP method, pagination response or missing CRUD schema was invented. Books/Branches/Catalog/Borrowing namespaces are ready, but their real hooks and Route Handlers remain blocked on verified contracts. No backend changes were made without approval.

## Provider and defaults

`src/lib/query/query-client.ts` exports `createQueryClient()`. Each server call creates a new client; there is no server singleton. `src/providers/QueryProvider.tsx` owns one stable client per mounted application provider and is integrated through the existing root `Providers` component.

| Setting               | Default                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------- |
| staleTime             | 60 seconds                                                                                    |
| browser gcTime        | 5 minutes                                                                                     |
| server gcTime         | Infinity: no retention timer; request-local client is cleared after dehydration               |
| Query retry           | At most one retry for normalized 408/429/500/502/503/504 errors                               |
| Non-retriable         | 400/401/403/404/409/422, cancellation, invalid response schemas and unrecognized local errors |
| Focus refetch         | Off globally; current-user query opts into stale refetch on focus                             |
| Reconnect refetch     | On                                                                                            |
| Mutation retry        | Off                                                                                           |
| Mutation gcTime       | 0 once unused                                                                                 |
| Mutation network mode | Always: fail rather than silently queue an offline write                                      |

Modules override individual options in their own hooks/query-options factories. Auth and mock queries explicitly disable retries. No optimistic writes are introduced. Query Devtools were not added: they were optional and would add an unnecessary dependency for the current scope.

`QueryScopeProvider` receives only the safe authenticated account ID and data source. Keys and cache metadata include that identity; no JWT is used as an identifier. Former accounts' private queries/mutations are removed while preserving the new account's hydrated entries. Existing login/logout/account-switch and expiry flows still clear user-specific cache state. No query persistence in browser storage is enabled.

## Centralized keys

`src/lib/query/query-keys.ts` defines auth, users, books, branches, catalog, borrowings and dashboard namespaces. Each has `all`, `lists(scope)`, `list(scope, filters)`, `details(scope)`, `detail(scope, id)` and CRUD mutation keys. All return readonly tuples using `as const`.

```ts
const scope = { userId: authenticatedUser.id, source: "live" } as const;
queryKeys.users.list(scope, {
  page: 2,
  pageSize: 20,
  search: "reader",
  sortBy: "name",
  sortOrder: "asc",
  filters: { is_active: true },
});
queryKeys.users.detail(scope, selectedId);
queryKeys.dashboard.statistics(scope);
```

This illustrates cache identity, not an existing Users HTTP query contract. Actual request parameter names/filters must come from the backend contract before implementation. No query-key arrays remain hardcoded in presentation components or hooks. Module-wide `all` prefixes exist for explicit maintenance; routine mutations use account-scoped prefixes.

## Users hooks and UI behavior

`features/users/hooks/` contains `useUsers`, `useUser`, `useCreateUser`, `useUpdateUser`, `useDeleteUser`, mock-access enforcement and targeted invalidation. Query/mutation logic was removed from the presentation component and the old combined `use-users.ts` implementation was deleted.

The bounded fixture list supports ID/name search, positive page/pageSize, sorting by existing id/name/email/username and exact filters on those fields. It consumes cancellation signals. This is clearly mock filtering, not an assertion of backend pagination support. No new pagination controls or table redesign were added. Previous list data is retained during filter changes only when account and source match; it is never reused as another account's placeholder.

Dependent queries stay disabled without a verified account ID. Mock operations additionally require explicit mock scope even if a caller manually refetches a disabled query. The real `useUser` read shares the auth current-user cache, avoiding duplicate profile implementations and requests.

After successful User creation, user lists and relevant dashboard statistics are invalidated. Updates additionally invalidate the exact detail ID; deletes remove that detail and invalidate lists/statistics. Account/source scope prevents invalidating other users' data. Unrelated Books queries are not invalidated. Form input remains on errors, and mutation observers are reset after handling outcomes so submitted passwords are not retained unnecessarily. Mock records never contain passwords.

For future acquire/return hooks, invalidate affected borrowing lists, book lists/availability details and dashboard statistics using these same scoped factories. Do not clear the whole application cache for a normal mutation. Use optimistic updates only with explicit rollback semantics.

## Server rendering and safe hydration

Admin and member layouts authorize first, then call `prefetchCurrentUser(user.id)` from `src/lib/query/server.ts`. It creates a fresh QueryClient and prefetches through the **server-only service directly**, not the application's BFF. The existing React request memoization shares the guard's backend `/me` read. The client is cleared in a finally block after dehydration.

Both sides use `currentUserOptions` and `queryKeys.auth.currentUser(userId)`. Layouts pass the safe snapshot to `HydrationBoundary` and establish account scope. The header consumes `useUser`; fresh hydrated data avoids an initial duplicate browser request.

The client factory dehydrates only successful queries explicitly marked `meta.safeToDehydrate === true`, and **never mutations**. Current-user responses are schema-validated and reduced to safe application identity before caching. No access token, password, password hash, raw Axios error or request headers enter dehydrated state. Error queries and unmarked queries are excluded. The marker is an explicit developer promise: never mark arbitrary payloads safe without validating/mapping their DTOs first.

```tsx
// Existing working server-rendering pattern:
const user = await requireRole("admin");
const state = await prefetchCurrentUser(user.id);
return (
  <HydrationBoundary state={state}>
    <QueryScopeProvider userId={user.id} source="live">
      {children}
    </QueryScopeProvider>
  </HydrationBoundary>
);
```

## Adding a real module operation

1. **Verify the backend endpoint.** Inspect routers/OpenAPI for path, method, DTOs, pagination/search parameters and authorization. If absent, document the gap and obtain approval for backend work. Do not use the public register endpoint as admin Add User.
2. **Define endpoints and schemas.** Add the verified backend path/builder to `services/<module>/<module>.api.ts`; keep BFF paths separately named. Add backend-matching DTOs and Zod response/input schemas. Do not leak audit/credential fields into view models.
3. **Implement the server-only service.** Import `server-only`, use `serverHttp()` and shared typed HTTP methods, pass AbortSignal where applicable, validate/map the response and leave credentials server-side. Never duplicate Axios setup.
4. **Add an explicit Route Handler.** Verify the cookie and role with `authenticate`/`authorizeRole` on every request. Parse filters/pagination with Zod, call that one module service and forward `request.signal`. Return `privateJson`/`routeError`. For mutations, validate Origin or equivalent CSRF protection and inputs. Never accept an arbitrary upstream URL/path. Backend authorization remains final.
5. **Choose the key.** Use the centralized account/source list/detail/mutation key, including every parameter that changes the result. Add domain-specific key extensions to the central factory when a verified new operation requires them.
6. **Add the query hook.** Client hooks call `browserHttp` with the explicit BFF path, schema and TanStack `signal`. Use `enabled` when IDs or account scope are unavailable. Put reusable query-options construction in a shared pure module if SSR must use the same key/options.
7. **Add mutation hooks.** Use `useMutation`, the centralized mutation key, no automatic retry and the explicit same-origin mutation handler. Invalidate only affected scoped lists/details/statistics after success. Preserve inputs and map normalized field errors on failure.
8. **Prefetch when useful.** In a Server Component create a fresh client, authorize, and prefetch using the server service. Use identical keys in the browser hook. Map safe DTOs, opt in to safe dehydration and render HydrationBoundary. Clear the server client afterward; never serialize credentials or use an internal HTTP loopback.
9. **Verify behavior.** Test filter/key isolation, authorization, errors, cancellations, invalidation, SSR/no duplicate reads, cache clearing on account changes and sensitive-field exclusion. Run lint, TypeScript, build and integration tests.

## Verification and limits

`tests/query.spec.ts` verifies key isolation, retry rules, single-execution mutations, separate server clients, safe hydration, mutation exclusion, targeted invalidation, former-account cache removal, bounded/cancellable mock filtering and live-mode rejection. Its browser test confirms **one** backend current-user read and **zero** duplicate initial BFF requests, and checks that the RSC response contains no token/hash. Existing auth/authorization/CRUD UI tests remain intact. Tests use an isolated auth-contract fixture and no real database records. The missing backend module contracts remain the blocker to a real administrator Users CRUD example and Books/Branches/Catalog API hooks.
