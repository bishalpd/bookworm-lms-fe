# Server-first API architecture

This foundation targets the installed Next.js **16.5.1**, TypeScript strict mode, React, Ant Design, Tailwind CSS, Axios, TanStack Query and Zod. Backend code is unchanged. The application still has a development-only mock admin preview; live user CRUD/dashboard APIs do not exist.

## Request flow

TanStack Query defaults, account-scoped keys, safe server hydration, feature hooks and the module extension workflow are documented in [QUERY_ARCHITECTURE.md](QUERY_ARCHITECTURE.md).

```text
Server Component ──────────────────┐
Server Action (validated mutation) ├─ module.server.ts → serverHttp → FastAPI
Route Handler ← browserHttp ← hook┘
```

Server Components call services directly for initial reads; they do not request their own BFF over HTTP. The admin layout demonstrates an uncached server-side `/auth/me` read outside mock mode and checks the database role. Live admin content remains unavailable because backend admin endpoints are absent. The development mock layout retains its existing visual behavior and browser-local fictional data.

## Files and responsibilities

| Location                                | Responsibility                                                                                                                                 |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/http/server-client.ts`         | Server-only request-scoped Axios client; awaited `cookies()`, bearer header, timeout, fixed origin, no redirects, relative endpoint validation |
| `src/lib/http/browser-client.ts`        | Same-origin `/api` calls only; no token access; normalized errors; one auth-expiry event per session                                           |
| `src/lib/http/http-request.ts`          | Typed GET/POST/PUT/PATCH/DELETE; request/response generics, params, headers, AbortSignal, JSON, URLSearchParams and FormData                   |
| `src/lib/http/http-error.ts`            | Serializable `HttpError`, safe validation fields, timeout/network/cancellation/status normalization                                            |
| `src/lib/http/route-response.ts`        | Private/no-store JSON success responses and sanitized BFF error responses                                                                      |
| `src/lib/config/server-env.ts`          | Lazy Zod validation of private `BACKEND_API_URL`; rejects credentials, query strings and non-HTTP origins                                      |
| `src/services/<module>/*.api.ts`        | Verified backend endpoint definitions and separate BFF endpoint constants                                                                      |
| `src/services/<module>/*.server.ts`     | `import 'server-only'` services; backend transport and response validation                                                                     |
| `src/features/auth/auth.schema.ts`      | Verified auth input/response schemas, UI confirmation validation; strips unexpected response properties                                        |
| `src/features/auth/auth.actions.ts`     | Login, register, own password change and local logout Server Actions                                                                           |
| `src/features/auth/use-current-user.ts` | Browser-side BFF query hook; accepts initial server data                                                                                       |
| `src/features/users/users.schemas.ts`   | Separate UI/mock schemas, also used by Ant Form field validators                                                                               |
| `src/features/users/use-users.ts`       | Existing mock query/mutation logic; no invented backend calls                                                                                  |
| `src/types/api.ts`                      | Existing backend DTOs; mock view models are in `features/users/users.types.ts`                                                                 |

Ant Design remains the form library. Zod supplies shared validation rather than adding a second form framework. No visual styles or reference assets were changed.

## Supported API operations

| Service          | Backend contract                    | Encoding/access                  |
| ---------------- | ----------------------------------- | -------------------------------- |
| `signIn`         | POST `/api/v1/auth/login`           | URL-encoded; public              |
| `signUp`         | POST `/api/v1/auth/register`        | JSON; public member registration |
| `getCurrentUser` | GET `/api/v1/auth/me`               | Authenticated                    |
| `changePassword` | POST `/api/v1/auth/change-password` | JSON; current user only          |

There are no users, books, branches, catalog or dashboard endpoints. Their requested module files therefore contain empty endpoint registries/server-only boundaries and no service functions. In particular, registration is not an admin Add User operation. There are no refresh/logout/revocation endpoints; no refresh or guessed backend logout request is made. API root and DB health exist but are not needed by application features.

OpenAPI was generated in memory from the unchanged FastAPI application. Actual custom exception handlers return `{success, status_code, message, data}` and validation entries `{field, message}`, whereas generated OpenAPI still describes FastAPI's default `detail` validation response. Error normalization supports both. No schema correction was made to the backend.

## Environment and session handling

```dotenv
BACKEND_API_URL=http://localhost:8000
# Optional development preview only. Omit for the live server-auth boundary.
BOOKWORM_DATA_MODE=mock
```

Backend configuration is private and read only by server-only code. Set deployment values at runtime; no `NEXT_PUBLIC` backend URL, token, or secret is used. Builds do not need a running backend. Authenticated pages and BFF responses are dynamic/private, without a shared user-data cache.

`signInAction` validates input, submits URL-encoded credentials, creates the `access_token` HttpOnly cookie through `lib/auth/session.ts`, then verifies the session with `/me`. Failed verification clears the new session. Cookie settings are SameSite=Lax, Path=/, Secure in production and expiry aligned with JWT exp. JWT claims set lifetime only; backend /me supplies identity and role. Successful actions return only a fixed internal redirect destination. `requireAuth` and `requireRole` guard protected layouts/pages; React request-scoped memoization avoids shared user caches. The BFF exposes only minimal id/name/role and clears invalid sessions. See AUTHENTICATION.md for the completed flows.

Server Actions use Next.js POST and Origin/Host protections; do not widen allowed origins. Every future mutation Route Handler must explicitly validate same-origin requests (or use a CSRF token), authenticate the user and enforce the required role through backend-validated identity. Never create an arbitrary path/URL forwarding route or forward browser Authorization/Cookie headers upstream. The present BFF exposes only GET `/api/auth/me`.

The browser interceptor dispatches `bookworm:auth-expired` once on 401. The provider clears cached data and returns protected views to Sign In without redirect loops. Connected auth forms and logout clear queries, reset the notification guard and navigate to server-selected internal destinations. No automatic auth retries or refresh-token mechanism exists.

## Typed requests and errors

`serverHttp()` defaults to authenticated access. Use `{authenticated:false}` only for verified public operations. Each call creates a fresh Axios instance and reads the current request's cookie; mutable auth defaults are never shared. Internal login verification may provide the freshly issued token explicitly to the server-only service.

```ts
const http = await serverHttp();
const result = await http.get<APIResponse<UserResponse>>(authApi.me, {
  signal,
  schema: apiResponseSchema(userResponseSchema),
});
// result is the backend envelope itself, not {data: <backend envelope>}.
```

POST/PUT/PATCH take `<TResponse, TBody>` generics. DELETE also supports an optional typed body. `contentType:'application/x-www-form-urlencoded'` requires URLSearchParams; multipart requires native FormData and lets Axios generate its boundary. Custom headers and query params are per request. AbortSignal propagates from the hook to the browser client and from the Route Handler request to the backend client. Do not serialize Axios errors or log request payloads/configuration.

Services preserve successful backend response envelopes. BFF errors intentionally use the frontend-owned structure `{error:{status,code,message,fields}}`, while Server Actions return the discriminated union `{ok:true,data}` or `{ok:false,error}`. Neither adds a second successful `data` wrapper to backend service responses. Errors are thrown as `HttpError` in HTTP/service calls. Expected 400/401/403/404/409/422 messages and safe field validation entries are retained; 5xx messages are sanitized. Network failure maps to 503, timeout to 504, cancellation to code `CANCELED`/499, and invalid response schemas to 502. Neither raw password values nor Axios headers/configuration are retained in normalized errors.

## Adding an endpoint

1. Verify its method, path, request/response and authorization in backend source and OpenAPI. If absent, document the gap and obtain approval for backend work.
2. Add its path/builder to the appropriate `services/<module>/<module>.api.ts`. Do not place endpoint strings in UI, hooks or pages.
3. Add DTOs and Zod schemas matching the actual contract. Distinguish UI models from backend DTOs.
4. Add a server-only service using `serverHttp()` and the shared HTTP methods, with response validation and cancellation. Do not duplicate Axios configuration.
5. For initial reads, call the service from a Server Component and pass only serializable, non-sensitive data to the client. Supply initial data to a query hook or use query hydration as needed. Do not cache authenticated reads across users.
6. For interactive queries, add an explicit Route Handler. Use `privateJson`/`routeError`, forward `request.signal`, and put its browser path in the module's BFF constants. For mutations, add authorization and CSRF protection; appropriate forms may use Server Actions instead.
7. Add a query/mutation hook, invalidate affected query keys on success, map field errors to the Ant Form and preserve inputs on failure. Do not refresh automatically unless the backend provides that contract.
8. Test against an isolated backend fixture, then run typecheck, lint, build and relevant Playwright tests.

## Verification and current limits

`tests/http.spec.ts` covers all five methods, form encoding, multipart bodies, cancellation, timeout/network/status errors, validation sanitization, invalid response handling, optional update password, concurrent authenticated BFF identities, expired-cookie clearing and private caching. It uses `tests/fixtures/backend.mjs` on port 8101; no real database or FastAPI records are accessed. Playwright starts the frontend with that private backend URL. The existing four UI tests still exercise the mock CRUD preview.

The frontend directory has no Git repository, so source was inspected before targeted edits rather than relying on a clean frontend Git status. Backend Git status remains clean. Production deployment still requires backend operational/security controls, actual admin module APIs, and approved authentication UI. Live login/password actions have not been exercised against the real FastAPI database.
