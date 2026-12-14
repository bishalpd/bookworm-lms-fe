# Phase-one verification — 14 December 2026

## Member reference screens follow-up

Implemented `/member/dashboard`, borrowed/returned `/member/catalog` and `/member/books` using reference boards 07–10 and 14. Added the compact MemberSidebar/shell, dashboard cards/quote/brand/chart, table branding strip, available-only inventory selection, acquisition/removal/cancellation and whole-record return/read-only historical dialogs. Shared loan table/summary components now also serve administrator details. Every member page retains independent role verification. No dependencies, backend source/contracts, schemas or migrations changed; backend Git status is clean.

Mock records use an account/source-scoped QueryClient snapshot. Zustand owns only the in-memory cart; owner changes, logout and auth expiry clear it. Existing persistence remains the Catalog-tab allowlist, excluding cart/user/token data. The existing user-selected development preview setting `BOOKWORM_DATA_MODE=live` remains intact. Due dates for new mock acquisitions show “Not available in preview”; no loan duration or pre-created persisted loan ID was invented. Existing fixture dates and whole-record return behavior are documented in `MEMBER_UI.md` as awaiting backend contracts. Cross-browser concurrency remains a backend integration requirement.

Checks passed: `npm run lint`, `npm run typecheck`, `npm test` (**48 passed**) and `npm run build`. A final `npm test -- tests/member.spec.ts` run passed all **7 member tests** after modal geometry/secondary-button refinements. Tests cover initial counts/navigation, cart selection across search, synchronized totals/removal, empty-cart disabling, cancellation, duplicate acquisition/return clicks, own-record restrictions, repeated-return/availability conflicts, immediate list/inventory/chart refresh, account switching/logout, runtime errors and tablet/mobile dialogs at 768px/390px. No hydration failures remain. Early checks identified and corrected the acquisition icon's accessible name, mobile chart intrinsic width and absolutely positioned screen-reader labels escaping horizontally scrolling inventory cells.

`node scripts/compare-member-references.mjs` generated application-frame side-by-side comparisons and pixel differences, plus separate acquisition/return/historical popup comparisons. Inspected desktop/mobile captures and cropped reference comparisons. Generated artifacts are under `test-results/visual` and `test-results/comparisons`, not approved baselines. Existing logo/font/icon approximations and fictional record counts differ from the illustrative board; no pixel-perfect claim is made. Member mobile stacking/scrolling is an implementation decision.

Changed files are grouped under `features/member`, `mocks/member-library.ts`, member route layout/pages, `components/layout/member-shell.tsx`, shared loan-details/admin Catalog reuse, `stores/app-store.ts`, `tests/member.spec.ts`, the member comparison script, README and `MEMBER_UI.md`.

## Mock library screens and Zustand follow-up

Implemented mock administrator Catalog (Borrowed/Overdue and read-only detail popup), Book Management and Branch Management (search, validated Add/Update, View, confirmed Delete). Reused the shell, shared tables/modals and central Query keys; added scoped mock hooks, feature DTOs, fixtures and module CSS. Thin page components retain independent administrator guards. Existing backend files are unchanged (`git -C ../bookworm-backend status --short` clean).

Added the user-requested `zustand` dependency, with a per-Provider vanilla store, `persist` allowlisting only Catalog tab preference, and development-only Redux DevTools integration. Safe verified id/name/role are stored in memory only. Logout/401 clears user state and query caches. Persisted identity and token fields are ignored. Preserved the user's explicit choice of `BOOKWORM_DATA_MODE=live` for the existing development mock-preview behavior; adjusted test configuration and README accordingly. Actual library APIs remain absent.

Final checks passed: `npm run lint`, `npm run typecheck`, `npm test` (**41 passed**) and `npm run build`. `npm install zustand` reported zero vulnerabilities. Five new Playwright tests cover independent stores, identity exclusion from persistence, both CRUD workflows, validation, string contact numbers, cancellation, empty search, Catalog totals/tab persistence/logout, desktop row heights and mobile overflow/dialog actions. Updated existing auth tests to assert the precise persisted preference allowlist and protected navigation to the implemented Catalog. Runtime errors are checked in new screen tests. Initial verification found and corrected inherited table widths, preference-write ordering and a force-rendered modal hydration mismatch; final run has no hydration failures. The existing User modal's development-only unconnected-form warning remains.

`node scripts/compare-library-references.mjs` generated cropped frame side-by-side comparisons and image differences for Books, Branches, Catalog and Overdue, plus separate Book/Branch/loan popup comparisons. Inspected final desktop and mobile screenshots and reference comparisons. Artifacts: `test-results/visual` and `test-results/comparisons`. No baseline is approved; logo/font/icon differences remain approximate. Compact Book form width is a documented readable adaptation. Details and future API integration notes: `MOCK_LIBRARY.md`.

Changed areas: `src/stores`, `src/providers`, shared `ui.tsx`, header/logout components, `features/books`, `features/branches`, `features/catalog`, `features/shared`, `mocks/library.ts`, three administrator page entries, package manifests, Playwright configuration/tests, reference-comparison script and documentation. No backend schema/contract/dependency changes or migrations.

## TanStack Query infrastructure follow-up

Added the request-scoped query-client factory, application QueryProvider, centralized typed keys, account/source cache boundaries, safe current-user server prefetch/hydration, feature-specific Users hooks, and targeted mutation invalidation. Updated the header, mock Users page and dashboard to use these hooks. Documentation: `QUERY_ARCHITECTURE.md` and README. Added six query integration tests in `tests/query.spec.ts` and fixture request diagnostics.

Final checks passed: `npm run lint`, `npm run typecheck`, `npm test` (**36 passed**) and `npm run build`. Tests verify retry exclusions, single-attempt mutations, account isolation, safe dehydration, scoped invalidation, filtering/pagination/cancellation and current-user hydration without a duplicate initial browser request. Existing authentication, authorization and UI tests also pass. Tests use isolated fictional fixtures rather than a live database. No new visual design was introduced; no new screenshot parity claim is made.

Backend status remains clean. No dependencies were added or changed. Actual administrator Users CRUD and Books/Branches/Catalog APIs remain unavailable in the verified backend: Users CRUD remains explicitly mocked in development, and the real service/BFF/hydration example reads the authenticated current user only. Missing module hooks and endpoint integration remain blocked on backend contracts; no arbitrary proxy or guessed endpoints were added.

## Route protection and authorization follow-up

Verified installed Next.js 16.5.1 and actual backend role names `admin`/`member`; read bundled proxy, matcher and framework-error guidance. Added only `src/proxy.ts`, with cookie-presence checks and constant asset/API exclusions, no backend requests or JWT permission decoding. Replaced `lib/auth/guards.ts` with `authorization.ts`: authenticated operation checks throw safe 401/403; page guards redirect based on trusted backend identity; public auth pages redirect only after successful verification. Added a cookie-cleanup handler that rechecks invalid sessions and preserves valid ones, plus guarded admin-session BFF/Server Action boundaries. Protected own-password mutation now explicitly verifies authentication. Guards remain on layouts and every protected page.

Retained established `/member` routes instead of migrating to `/user`. Added guarded unavailable pages for admin catalog/books/branches and member catalog/books, and enabled their admin navigation links. No missing backend CRUD APIs were invented. Safe backend name/role remains in the shared header. Session-aware root/auth layouts and protected BFF handlers are explicitly dynamic; authorization catches preserve Next.js control-flow signals with the installed documented `unstable_rethrow` helper. No dependencies or backend files changed.

Final checks: `npm run build` **passed**, `npm run typecheck` **passed**, `npm run lint` **passed without warnings**, `npm test` **30 passed**. The six new authorization tests cover matcher/static/API exclusions, all requested direct protected URLs, public-page redirects for both roles, expired/invalid/inactive cookie cleanup, no loops, valid-session preservation by cleanup, client navigation after expiry, role restrictions and direct admin API/Server Action invocation. Route Handlers return real HTTP 401/403; Next.js Server Actions return typed `error.status` 401/403 through the normal RPC transport. Direct regular-member calls to the admin action are denied even when the generated action ID is known. Tests use only the isolated backend fixture, not real database records.

Verification caught and corrected local-host canonicalization in absolute proxy redirects, the proxy framework's absolute-URL requirement, a logout-test timing race, and a prerender control-flow signal being normalized as an ordinary auth error. Earlier failed checks were resolved and the complete suite rerun. The installed matcher test helper retains its legacy name `unstable_doesMiddlewareMatch`; there is no middleware.ts. Build output confirms all session-aware routes are dynamic and reports the proxy. Expected CSRF-rejection output and the previously documented development-only fixture/Form notices are non-failing test output.

Changed files: `src/proxy.ts`; consolidated `lib/auth/authorization.ts` and removal of old guards; guard imports in root/admin/member layouts and pages; public auth layout; auth action/API definitions; new admin-session and cleanup handlers plus dynamic current-user handler; five guarded placeholder pages and shared unavailable component; admin navigation links; `tests/authorization.spec.ts` and logout timing in existing auth integration tests; AUTHORIZATION.md and updated README/AUTHENTICATION/verification notes. Backend Git status remains clean. Missing library module APIs, temporary original-asset approximations and lack of JWT revocation remain existing limitations. No visual parity or live-database authorization claim is made by this routing task.

## Completed FastAPI authentication integration

Re-read AGENTS.md and the installed Next.js 16.5.1 cookies, redirect and Server Action/CSRF guidance. Re-inspected FastAPI routers, input/output schemas, JWT expiry, current-user dependencies, role seeding and generated OpenAPI in memory. Only verified login/register/me/change-password contracts are used. Backend Git status remains clean; dependencies were not changed.

Implemented/connected `signIn` and `signUp` server-only services; minimal current-user data with React request-scoped memoization; server-validated `signInAction`, `signUpAction`, `signOutAction`; requested `lib/auth/session.ts` helpers and `access_token` cookie; server `requireAuth`/`requireRole` guards; fixed role destinations; cache-clearing navigation and logout; session failure cleanup; and private BFF responses. The auth pages now pass real Server Actions. Protected layouts and pages verify backend role even when explicitly using development mock library data. Header identity now comes from backend /me. Added a minimal protected member destination because the full member dashboard/library APIs are not implemented. Auth visuals and single-border focus styles are unchanged.

Changed-file groups: `src/services/auth/auth.server.ts`; `src/features/auth` actions/types/schema/submission/query logic and Sign In/logout controls; `src/lib/auth` session/name/roles/guards and shared server HTTP cookie read; auth/admin/member/root pages/layouts and access-denied landing; admin shell/header, providers and current-user BFF; `.env.example` plus a missing credential-free `.env.local`; dedicated test output/port config, ESLint/Git ignores and generated Next type paths; fixture tokens/backend and auth/admin/HTTP tests; AUTHENTICATION.md and refreshed setup/UI/architecture documentation.

Final checks: `npm test` **24 passed**; `npm run build` passed; `npm run typecheck` passed; `npm run lint` passed without warnings. End-to-end tests exercise actual Next.js Server Actions against an isolated backend fixture, not real database records. Coverage includes member/admin login, exact URL encoding, trusted backend roles despite misleading JWT claims, private expiry-aligned cookie attributes, no tokens/passwords in action/current-user response bodies, missing/expired/forged sessions, unsupported roles, failed post-login /me cleanup, registration and duplicate errors, invalid data bypassing client validation, stripped privileged registration fields, logout and post-logout protection, repeat-submit suppression, no browser storage, private caching and CSRF rejection. Existing admin and responsive auth checks pass.

Initial verification found Playwright reusing an unrelated port-3000 server without fixture configuration. Tests now start a separate port-3100 frontend with `.next-playwright` output, preserving the existing server. A duplicate fixture email in an old UI test was corrected. Earlier failures were not ignored. Next.js logs the expected rejection during the deliberate cross-origin test. Pre-existing Ant Form warnings and Node fixture module-detection notices are non-failing development output.

The real backend root at localhost:8000 was not reachable, so actual database login/registration is unverified. A running backend and configured database are required for local use. The fixture suite verifies local HTTP cookie behavior; production Secure behavior follows the NODE_ENV setting in server cookie options. No logout/revocation or refresh endpoint exists: clearing cookies cannot invalidate a copied JWT. Live admin/member library data APIs remain missing, and the earlier logo/font approximations remain documented. Full flow/startup instructions are in AUTHENTICATION.md.

## Supplied split-panel auth reference update

Updated auth pages to the newly supplied desktop design: white Sign In form left/black branding right, reversed Sign Up panels, rounded inward black corners, large white logo and outlined cross-page buttons. Sign Up uses a paired-field grid, while keeping the existing verified Name/Email/Username/Password/Confirm Password fields. Unsupported contact-number and password-reset behavior was not introduced. Existing temporary logo artwork and auth submission behavior are unchanged. Mobile stacks form above branding, with single-column registration fields at 320px.

Changed files: auth Server Component page wrappers/group layout; `AuthLayout.tsx`; `SignInForm.tsx`; `SignUpForm.tsx`; scoped `auth.css`; responsive assertions in `tests/auth.spec.tsx`; AUTH_UI.md and this report. Final `npm run lint`, `npm run typecheck`, `npm run build`, and `npx playwright test tests/auth.spec.tsx` passed (**8 tests**). Inspected desktop Sign In/Sign Up and mobile Sign In captures; tests verify reversed desktop panel positions, mobile stacking, links, no horizontal overflow and existing validation. Captures remain in `test-results/visual/auth-*.png`. Backend Git status is clean. Remaining differences are documented asset approximations and intentional field-contract preservation; exact visual parity is not claimed.

## Authentication UI follow-up — 14 December 2026

Added `/sign-in` and `/sign-up` Server Component pages and shared auth layout. Implemented reusable client forms, text/password controls, primary button, form error/status feedback and a guarded submission hook. Consolidated the prior auth schemas into the requested `features/auth/auth.schema.ts` and moved inferred/action types into `auth.types.ts`; updated existing action/service/hook imports. Added confirmation validation and a registration payload mapper that strips confirmation and unsupported role fields. No backend files, dependency versions, existing styles, or brand artwork changed.

Read repository instructions and the installed Next.js Server/Client Component guide. Inspected actual FastAPI login/register schemas and services, plus reference boards 05 and 11–15 for form geometry, branding, typography, buttons and states. The complete auth layout is a provisional centered white panel on gray, documented in AUTH_UI.md. Existing SVG branding is a previously documented temporary approximation; Montserrat remains provisional. No full-page visual parity claim is made.

Checks run:

- `npm run typecheck` — passed after correcting field-error key inference.
- `npm run lint` — passed after replacing test createElement children props with JSX; no rules disabled.
- `npm run build` — passed; `/sign-in` and `/sign-up` generated as static pages.
- `npm test` — **16 tests passed**, including eight auth tests and all existing admin/HTTP tests.
- Final `npx playwright test tests/auth.spec.tsx` — **8 auth tests passed** after improving capture scroll positioning and fully visible logo checks. Final lint and TypeScript checks also passed.

Auth tests cover field validation, confirmation matching, input autocomplete, keyboard password visibility, focus on first error, cross-page links, prepared loading/error/success component markup, duplicate-account action errors, payload exclusion of confirmation/role, and no authentication POST/storage/session creation from the unconnected page. They also capture and inspect 1440×810 desktop, 768×1024 tablet, 390×844 mobile and 320×568 small mobile. Both forms avoid horizontal overflow; the small mobile Sign Up form scrolls vertically. Captures are `test-results/visual/auth-*.png`. Inspected desktop Sign In/Sign Up, tablet Sign Up, mobile Sign In and small-mobile Sign Up captures against the reference component treatments. There is no full-page auth reference or approved screenshot baseline.

Application pages do not pass the existing Server Actions yet. Valid form submission honestly reports that credentials were not submitted/account not created. Pending, server-error and successful registration feedback are prepared for a real callback and tested with isolated test-only results; no fake auth route, session or default success is implemented. Real authentication integration is outside this UI-first scope. Backend Git status remains clean. Changed-file groups: auth routes/layout; auth schema/types/submission hook and components/CSS; updated existing auth imports; `tests/auth.spec.tsx`; AUTH_UI.md, README.md, ARCHITECTURE.md and this report.

## Server-first architecture follow-up — 14 December 2026

Re-inspected root/frontend AGENTS.md, frontend dependencies and source, backend models/schemas/routers/auth dependencies/error handlers and the generated in-memory OpenAPI. Installed Next.js is 16.5.1; its bundled cookies, Route Handler and Server Action documentation was read before implementation. No backend file was changed, and final backend Git status is clean.

Added `src/lib/http/{server-client,browser-client,http-request,http-error,route-response}.ts`, private server environment validation, server cookie/session helpers, verified auth endpoint definitions/services, auth Zod schemas, auth Server Actions, GET `/api/auth/me` and a current-user query hook. Added the requested users/books/branches/catalog module files with empty endpoint registries and no invented live operations. Replaced the old `src/lib/api/client.ts` placeholder. Separated mock user view types, Zod form validation and query/mutation hooks; dashboard and Users now reuse the query hook. The admin Server Component supports initial backend session/role validation outside the existing explicit development mock preview. Added `.env.example` configuration, `ARCHITECTURE.md`, and updated README instructions. Styling/reference assets are unchanged.

Final checks:

- `npm run typecheck` — passed.
- `npm run lint` — passed, no lint warnings.
- `npm run build` — passed; admin pages and `/api/auth/me` are dynamic routes.
- `npm test` — **8 passed**: existing four UI tests plus typed HTTP methods/encoding, error/cancellation/schema handling, browser-origin/expiry notification behavior, and authenticated BFF integration. Tests used downloaded Playwright Chromium and an isolated fixture backend on port 8101, not the real database.
- `npm audit --omit=dev` — zero vulnerabilities; dependency installation also reported zero total vulnerabilities.
- Boundary search confirmed backend endpoint strings are confined to module definitions and Axios construction to shared HTTP infrastructure. No stale placeholder imports remain.

Concurrent BFF requests with different cookies returned distinct users; no private fixture fields escaped response schemas. Tests verified missing/expired credentials, expired-cookie clearing, 403/500/invalid-shape responses, no-store caching, all five HTTP methods, encoded forms, multipart bodies, query/custom headers, aborted requests, timeout/network errors, safe validation fields, external browser target rejection and one auth-expiry notification until reset. Tokens/request configuration are never part of normalized public errors or action results.

Limits: live authentication actions have not been tested against a real FastAPI database; no complete login UI or missing admin APIs were added. Backend logout/revocation/refresh remain unsupported. A pre-existing development-only Ant Form warning about accessing an unmounted modal form can still appear during UI tests; all behavior checks pass. The original mock preview's brand/font approximations remain as previously documented. `ARCHITECTURE.md` describes deployment prerequisites and endpoint extension steps. The rest of this report preserves the original phase-one verification record.

Implemented the admin shell, dashboard layout, and User Management with Add, Update, View and Delete modals in `bookworm-frontend`. No existing backend source, dependency, schema, or migration was changed; `git -C ../bookworm-backend status --short` returned no changes.

## Checks run

- `npm install` — installed frontend dependencies and wrote `package-lock.json`.
- `npx prettier --write src tests scripts *.ts *.mjs *.json README.md` — formatted new source/configuration; subsequent changed files were formatted individually.
- `npm run lint` — passed with no warnings in the final run.
- `npm run typecheck` — passed.
- `npm run build` — passed compilation, TypeScript checks and static route generation.
- `npm audit --json` — initial check identified a vulnerable Sharp version; updated the new frontend dependency to 0.35.6. Installation then reported zero vulnerabilities. Final `npm audit --omit=dev` also reported zero vulnerabilities.
- `npx playwright install chromium` — completed. Tests used locally installed Chrome through `$env:PLAYWRIGHT_CHANNEL='chrome'; npm test` while the download was running.
- Playwright — **4 tests passed**, covering dashboard and active navigation; search; required-field validation; Add/Update/View/Delete; optional blank update password; password exclusion from details; duplicate rejection; failed mutation preserving input; cancellation; Escape/focus restoration; load failure/retry; empty results; mobile dialog action visibility; and preview logout.
- `node scripts/compare-references.mjs` — generated application-frame side-by-side comparisons, application-frame absolute image differences, and separate popup comparisons.

Early verification exposed icon-derived accessible names, an ambiguous test alert selector, and screenshot timing during modal opening. These were corrected. Time is fixed without replacing browser timers. UI motion is disabled. Final desktop captures are **1440 × 810** for both dashboard and users, without horizontal desktop overflow; mobile capture is 390 × 844.

## Visual inspection

Inspected final dashboard, user table, popup comparisons, and small-screen modal captures. Adjusted pie orientation, legend width, dashboard row heights, table header/row spacing, and form geometry against the cropped references. Add modal measures 470 × 368 and View modal 470 × 374. Application frame crops exclude dark design-board canvas, captions, and selection outlines. Comparison files place the reference on the left and implementation on the right.

Artifacts are under `test-results/visual` and `test-results/comparisons`; the Playwright HTML report is under `playwright-report`. These generated files are ignored. No implementation screenshot has been accepted as an approved baseline. Differences remain in original brand/icon shapes, font certainty, fictional text, and some small control details; visual parity is approximate.

## Files and assumptions

- New application/configuration: `package.json`, lockfile, TypeScript/Next/PostCSS/ESLint/Playwright configuration, `.gitignore`, `.env.example`, framework-generated `AGENTS.md`.
- UI foundation: `src/app/layout.tsx`, `globals.css`, `src/theme`, `src/providers`, `src/components/layout`, `src/components/shared`.
- Pages/features: admin route layout, dashboard/users pages, `src/features/dashboard`, `src/features/users`.
- Data boundaries: `src/types/api.ts`, `src/lib/api/client.ts`, `src/mocks/users.ts`.
- Verification/documentation: `tests/admin.spec.ts`, `scripts/compare-references.mjs`, `README.md`, this report.

Mock mode must be explicitly selected and runs only in development. Production builds compile successfully but show the unavailable-preview screen. There is no claim of live authentication, role protection, or real admin mutations. Those require future approved backend contracts. Mock records reset on reload and never contain passwords. Dashboard counts other than user count are illustrative. Settings and dashboard detail actions remain unwired; later-module navigation is unavailable. The logo is a temporary SVG approximation and Montserrat is provisional. Exact assets, live APIs/audit data, metric formatting, and deletion/password-update policies remain open.
