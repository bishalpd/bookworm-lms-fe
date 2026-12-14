# Authentication integration

The frontend uses the existing FastAPI authentication contracts without backend changes. The supplied split-panel Sign In/Sign Up design and single-border focus treatment remain intact.

## Local configuration

```dotenv
BACKEND_API_URL=http://localhost:8000
BOOKWORM_DATA_MODE=live
```

`.env.example` contains no credentials. A missing `.env.local` was created from that example; an existing file would have been preserved. Start the backend independently from `bookworm-backend` with its configured environment and database, for example `./.venv/Scripts/python.exe -m uvicorn main:app --reload`. Start the frontend with `npm run dev`, then open `/sign-in` or `/sign-up`. The local backend root was not reachable during verification, so real database login/registration was not exercised.

`BOOKWORM_DATA_MODE=mock` optionally enables the earlier fictional admin dashboard/User Management data in development, **after a real admin session is verified**. It never bypasses authentication and never supplies fake auth results. Production always blocks that mock content. Live admin module APIs are still absent; verified admins see the authenticated shell and an explicit unavailable-data state. Members reach a minimal protected `/member/dashboard` landing page; no member metrics or loans are fabricated.

## Verified backend contracts

| Operation           | Backend path                        | Request                                                                                           |
| ------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| Sign in             | POST `/api/v1/auth/login`           | `application/x-www-form-urlencoded`: `username`, `password`; identifier accepts username or email |
| Sign up             | POST `/api/v1/auth/register`        | JSON: `name`, `email`, `username`, `password`; backend assigns `member`                           |
| Current user        | GET `/api/v1/auth/me`               | `Authorization: Bearer <token>`                                                                   |
| Own password change | POST `/api/v1/auth/change-password` | JSON: `current_password`, `new_password`; authenticated                                           |

Source routers, schemas, services, auth dependencies, token creation and role seed data were inspected; OpenAPI was generated in memory from the unchanged application. Successful backend envelopes are preserved in services. Expected failures return normalized messages/field errors without Axios request configuration or sensitive values.

## Sign in and session

1. `SignInForm` invokes `signInAction`; Zod validates again on the server. Both typed objects and FormData are accepted. Client validation cannot bypass server validation.
2. Server-only `signIn` calls FastAPI through the request-scoped server HTTP client with the verified URL-encoded field names.
3. Next.js `createSession` writes **`access_token`**, HttpOnly, SameSite=Lax, Path=/, Secure in production and non-Secure for local development. No Domain attribute is set. Expiry comes from the backend-issued JWT `exp`, not a hardcoded frontend duration. Claims are used only for cookie lifetime.
4. Server-only `getCurrentUser` reads the cookie and verifies it against FastAPI `/me`. The minimal application identity is `id`, `name`, `role`; email, username, audit fields and all unexpected backend properties are excluded from current-user props/BFF responses.
5. The server chooses `/admin/dashboard` or `/member/dashboard` from the **backend current-user role**, never JWT role claims or an input redirect URL. Unsupported roles and failed `/me` verification delete the newly created session and return a typed failure.
6. The action returns only `{ok:true,data:{redirectTo:<fixed internal destination>}}`. It never returns the token, credentials or user record. The client clears TanStack Query data, resets expiry notification state, replaces the route and refreshes server-rendered content. Navigation happens after the cookie-setting action completes; this avoids swallowing Next.js redirect exceptions inside the interactive form handler.

`src/lib/auth/session.ts` is server-only and exposes `createSession`, `getAccessToken`, and `deleteSession`. Only actions and Route Handlers mutate cookies. The retired `bookworm_access` cookie is deleted during logout/failure cleanup and is never accepted as an active session.

## Registration

`SignUpForm` validates frontend-only Confirm Password, removes it, and calls `signUpAction`. The server validates with the backend-matching Zod registration schema and strips unknown fields, including `role`, `role_id` and confirmation. Public registration cannot select a privileged role. Duplicate email/username and backend validation errors are displayed without clearing entered values. Successful registration does not log in automatically; it navigates to `/sign-in?registered=1`, which displays fixed success feedback.

## Authorization and logout

`src/lib/auth/authorization.ts` provides `requireAuth`/`requireRole` for page navigation and `authenticate`/`authorizeRole` for independent operation checks. The cookie-only `src/proxy.ts` optimistically redirects missing-cookie protected pages without backend calls. Invalid/expired sessions go through `/api/auth/clear-session` before returning to Sign In; valid users leave Sign In/Sign Up only after `/me` succeeds. Wrong-portal users go to their actual dashboard, unknown roles to `/access-denied`. Guards run in layouts **and every protected page**, because layouts can be reused. Current-user memoization remains request-scoped. Both `/api/auth/me` and admin-only `/api/admin/session` are private/no-store; the latter and its Server Action independently enforce admin authorization. See AUTHORIZATION.md for the full policy and route matrix.

`SignOutButton` invokes `signOutAction`, which deletes the cookie and returns `/sign-in`. The client clears user-specific query data and refreshes the router. Authentication expiry also clears client queries and returns protected views to Sign In without repeated redirect notifications. No token enters localStorage, sessionStorage, React state/context, Client Component props, or TanStack Query.

FastAPI has **no logout/revocation or refresh endpoint**. No service endpoint was invented. Clearing the local cookie does not invalidate an already-issued/copied JWT; it remains usable until backend expiry. There are no automatic auth mutation retries or refresh-token attempts. Password changes do not imply backend token revocation.

## CSRF and redirects

All browser auth mutations use Next.js Server Actions, which enforce POST and Origin/Host checks. No cross-origin allowedOrigins override was added. Tests verify that a forged Origin is rejected. There is no state-changing auth Route Handler; any future cookie-authenticated mutation handler must validate Origin or implement equivalent CSRF protection and recheck authorization. Backend targets remain fixed to private `BACKEND_API_URL`; browser clients use same-origin BFF paths. Redirect destinations are compile-time internal alternatives selected on the server; no `returnTo` or arbitrary URL is accepted.

## Tests

`npm test` starts an isolated fixture backend on 8101 and a separate Next.js server on **3100** with `.next-playwright` output. It never reuses the user's port-3000 server. The test fixture uses its own test-only signing key and memory-only records; it never accesses the real database. Fixture tokens deliberately claim an administrator role while `/me` returns a member to verify that decoded JWT permissions are ignored.

Integration coverage includes successful member/admin login, correct form encoding, invalid credentials, missing/expired/forged sessions, post-login verification failure cleanup, unknown roles, registration and duplicate errors, server validation bypass attempts, stripped privileged registration fields, role redirects, logout, duplicate-submit suppression, cookie attributes/expiry, absence of tokens/passwords in browser-visible response bodies, private caching, and CSRF rejection. Existing admin, responsive auth and HTTP tests remain in the suite. Real backend/database accounts were not used. Production Secure-cookie behavior is defined by `NODE_ENV`; the browser integration suite verifies the development HTTP configuration.

Run `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test`. No lint/type rules are disabled. See VERIFICATION.md for final results and changed-file inventory.
