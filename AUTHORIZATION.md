# Route protection and role authorization

Installed Next.js: **16.5.1**. The only interception file is `src/proxy.ts`, beside `src/app`; no middleware.ts is created. Backend role names come from the existing roles table/seed: **admin** and **member**. Backend code and dependencies are unchanged.

## Boundaries

- Proxy performs only a cookie-presence check for `/admin` and `/member` pages. It does not decode JWTs, trust client roles, or call FastAPI. Cookie presence is never considered authorization.
- The constant matcher excludes Next.js internals, API routes, favicon/robots/sitemap and file-extension paths, including images, fonts, scripts and styles. Public routes remain accessible to the server verifier. Actions pass through the proxy to their independent guards, including requests without a cookie.
- `src/lib/auth/authorization.ts` replaces `guards.ts`. `authenticate()` verifies `/me` and throws a safe 401 for missing, invalid, expired or inactive sessions. `authorizeRole()` verifies the session and throws 403 for a valid user with insufficient permissions. These helpers do not redirect operations.
- `requireAuth()` and `requireRole()` implement page navigation after backend verification. Protected layouts **and every protected page** call them. Wrong-portal users go to their actual dashboard; unknown roles go to `/access-denied`.
- Session-aware layouts/root and protected BFF handlers are explicitly dynamic. Auth error normalization preserves Next.js control-flow signals, including request-time cookie/prerender signals, through its installed `unstable_rethrow` API.
- `/sign-in` and `/sign-up` share a server auth layout that calls `redirectAuthenticatedUser()`. It sends a user away only after a successful backend `/me` response. Mere cookie presence never triggers a public-page redirect.
- GET `/api/auth/clear-session` revalidates an allegedly invalid session, deletes it only when invalid, and returns to `/sign-in`. A valid session is preserved and returned to its authorized portal. Backend outages preserve the cookie and return a private error rather than causing a loop. This handler is outside the proxy matcher and is the cookie-writing boundary for redirects from Server Components.

All destinations are fixed internal paths; no `next`, returnTo or external destination parameter is accepted. The cleanup handler uses a relative Location to retain the browser origin. Next.js proxy requires an absolute redirect URL; its local loopback normalization is corrected only for an actual 127.0.0.1 Host, without copying arbitrary Host/forwarded-host values into destinations.

## Routes

The previously established `/member` paths are retained instead of migrating to `/user`.

| Routes                                                                                  | Required access                                                 |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `/sign-in`, `/sign-up`                                                                  | Public; verified users redirected to their authorized dashboard |
| `/admin/dashboard`, `/admin/catalog`, `/admin/books`, `/admin/users`, `/admin/branches` | admin                                                           |
| `/member/dashboard`, `/member/catalog`, `/member/books`                                 | member                                                          |
| `/api/auth/me`                                                                          | Authenticated own identity                                      |
| `/api/admin/session`                                                                    | admin                                                           |
| `/api/auth/clear-session`                                                               | Public cleanup; rechecks and preserves valid sessions           |

Previously absent library-module pages have explicit guarded unavailable states. This does not implement their missing backend APIs or CRUD features. Admin navigation now reaches those protected placeholders. Existing admin/member layouts display only safe backend name/role information. Current-user data is limited to id/name/role and uses React request-scoped memoization; no cross-user cache or public authenticated-response cache is introduced.

## Protected operations

`getAdminSessionAction` and GET `/api/admin/session` provide admin-only session introspection, not library CRUD. Every request invokes `authorizeRole('admin')`; knowing or directly invoking the action ID does not grant access. The Route Handler delegates to that guarded server function and translates failures into real HTTP 401/403 without page redirects. Successful responses and errors are private/no-store.

`changePasswordAction` now explicitly calls `authenticate()` before processing the protected mutation. The verified FastAPI endpoint independently checks the user's token and account again; it is the final authority. Sign In/Sign Up are public actions, while logout is an idempotent cookie cleanup and remains callable when a session has already expired. All state-changing actions retain Next.js Origin/Host CSRF checks.

Server Actions use Next.js RPC transport and return typed serializable failures with `error.status` 401/403; the framework transport may be HTTP 200. Route Handlers use HTTP 401/403. No experimental auth-interrupt configuration or framework status override was added. Future sensitive handlers/actions must call `authenticate`/`authorizeRole` themselves and must not depend on proxy, layout reuse, navigation visibility or action-ID secrecy. No admin CRUD endpoints were invented in FastAPI.

## Verification

`tests/authorization.spec.ts` covers static/API matcher exclusions, optimistic cookie-only behavior, direct page requests, public-page redirects for both roles, invalid/expired/inactive cookie cleanup without loops, valid-session preservation by cleanup, wrong-role URL access, client navigation after expiry, and direct API/action invocation with absent/member/admin sessions. The installed Next.js testing API retains the legacy name `unstable_doesMiddlewareMatch`; it tests the proxy matcher without creating middleware.

The direct-action test reads the generated action manifest only within the test runner to obtain an action identifier, then posts the RPC directly. It verifies missing sessions receive 401 failures and members receive 403 failures even when bypassing all UI. Admins receive only their safe identity. Tests use the existing isolated fixture backend and port-3100 Next.js instance, never a real database or production records.

Run `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test`. The broader authentication suite also covers login, logout, cookie attributes, trusted backend roles despite misleading JWT claims, registration, CSRF and post-logout protection. Backend JWT revocation remains unsupported; clearing the cookie cannot invalidate a copied JWT. See VERIFICATION.md for final checks and changed files.
