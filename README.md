# BookWorm frontend — phase one

Member reference screens are now available at `/member/dashboard`, `/member/catalog` (Borrowed/Returned) and `/member/books`, including mock cart, acquisition and whole-record returns. See [MEMBER_UI.md](MEMBER_UI.md) for configuration, state boundaries and pending backend business rules.

Mock Catalog, Book Management and Branch Management are implemented, with Zustand display state, persisted Catalog selection and development Redux DevTools integration. See [MOCK_LIBRARY.md](MOCK_LIBRARY.md) for preview configuration, state ownership, screen behavior and future integration boundaries. Per the user's preference, `BOOKWORM_DATA_MODE=live` retains the existing development mock-preview behavior.

TanStack Query now uses a shared client factory/provider, account-scoped key factories, named Users hooks and safe current-user SSR hydration. See [QUERY_ARCHITECTURE.md](QUERY_ARCHITECTURE.md) for defaults, cache invalidation and the endpoint-to-hook workflow. Administrator Users CRUD APIs are still absent: those hooks remain explicit development mocks; the real working read uses the verified current-user endpoint.

Route protection uses Next.js 16 `src/proxy.ts` plus independent backend-verified authorization in pages and operations. Established `/member/...` routes are retained. See [AUTHORIZATION.md](AUTHORIZATION.md) for the route matrix, 401/403 behavior, authenticated public-page redirects, invalid-cookie cleanup and direct-bypass tests.

Responsive Sign In and Sign Up are available at `/sign-in` and `/sign-up` and are connected to FastAPI through server-only services and validated Server Actions. See [AUTHENTICATION.md](AUTHENTICATION.md) for setup, secure sessions, role guards, redirects and backend limitations. [AUTH_UI.md](AUTH_UI.md) documents the supplied design and existing temporary logo limitation.

The server-first HTTP/auth foundation is now implemented. See [ARCHITECTURE.md](ARCHITECTURE.md) for request flows, session handling, endpoint gaps, and how to add verified API operations. Set private `BACKEND_API_URL` in the server environment; browser code calls only explicit Next.js BFF handlers.

Independent Next.js frontend for the Admin dashboard and User Management reference screens. The backend is unchanged. Read the workspace `../AGENTS.md`; original design boards remain in `../references/`.

## Run locally

```powershell
npm ci
# Copy only if .env.local does not already exist; configure the backend independently.
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

Start FastAPI on localhost:8000, then open http://127.0.0.1:3000/sign-in or /sign-up. The server reads private BACKEND_API_URL; JWTs are stored only in the access_token HttpOnly cookie. Admins and members reach their authorized dashboards. Live library data remains unavailable until module APIs exist. The current BOOKWORM_DATA_MODE=live setting shows fictional admin data only in development and only after backend admin authentication. It never bypasses authentication or substitutes for failed APIs.

Mock users live only in browser memory and reset on reload. All names/emails are fictional. Passwords are never retained in mock records. Logout deletes the server cookie and clears user-specific queries. The stateless backend has no revocation endpoint, so logout cannot invalidate a copied JWT.

## Verification

```powershell
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
node scripts/compare-references.mjs
```

For installed Chrome set `$env:PLAYWRIGHT_CHANNEL='chrome'` before `npm test`. Tests use an isolated fixture backend on 8101 and a separate Next.js server/output directory on 3100, preserving the user's running port-3000 server. Auth tests never touch the real database. `test-results/visual/` contains captures; `test-results/comparisons/` contains cropped-reference comparisons. Query parameters `?fault=load` and `?fault=mutation` simulate development mock User Management errors. No screenshot is an approved regression baseline yet.

## Structure and limits

- `src/theme` and `src/app/globals.css`: monochrome tokens and shared geometry.
- `src/components`: admin shell, temporary brand approximation, table, actions, modal primitives and states.
- `src/features`: dashboard and user interactions; `src/mocks`: explicit local data service.
- `src/types/api.ts`: verified backend response types; UI/mock models are in `src/features/users/users.types.ts`.
- `src/lib/http`: server-only and browser HTTP infrastructure; `src/services`: verified endpoint registries and server services. No guessed admin endpoints are called.
- `tests`: Playwright behavior and visual captures; `scripts`: reference comparison artifacts.

Catalog, Books, and Branches remain visibly unavailable navigation items. Settings and dashboard trailing icons have no invented behavior. Original brand SVG, exact icons, and original font are missing; the vector mark is a temporary approximation and bundled Montserrat is provisional. Metric padding follows visual fixtures and remains a presentation choice.

Verified backend endpoints: register, login, current user, change password, API root and DB health. There are no user CRUD/dashboard endpoints, logout endpoint, or creator audit fields in responses. Public registration is not used as admin creation. Auth infrastructure provides HttpOnly session cookies, backend current-user validation and Server Actions; live admin integration still requires approved contracts and deletion/password-update policy. The provisional auth layouts are documented in AUTH_UI.md, and the explicit development mock preview remains separate from live authorization.
