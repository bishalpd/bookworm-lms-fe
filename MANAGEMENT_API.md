# User and branch API integration

Set `BOOKWORM_DATA_MODE=live` and `BACKEND_API_URL=http://localhost:8000` in `.env.local`, then restart Next.js. Sign in with an existing backend administrator account. `BOOKWORM_DATA_MODE=mock` explicitly enables development fixtures; production always uses live management.

## Behavior

- Existing user and branch screens call same-origin `/api/admin/users` and `/api/admin/branches` handlers for list, detail, POST create, PATCH update and DELETE.
- Handlers validate identity with backend `/auth/me`, require admin role, check mutation Origin/Host, attach the HttpOnly session token server-side, validate response shapes, strip unknown response fields, and return private/no-store responses.
- Every search uses a shared 350 ms trailing debounce while input text updates immediately. Live user/branch searches run on the backend. Lists request one active-record page sorted by ID, passing page and page_size (10 by default; 10/20/50/100 selectable). Table controls use backend totals. No live records are sliced or all-page aggregation performed in the frontend. Search/page-size changes reset to page 1; deletion of the last row recovers to the last valid page.
- Detail dialogs fetch actual creator identity/role, or show Not available. Passwords are never loaded into forms or details; blank update passwords are omitted. Branch contact numbers stay strings.
- Confirmed deletes use the existing backend DELETE operations, which deactivate records. Cancel does not mutate. Mutations refresh affected lists/details/statistics, preserve input on failure, and prevent repeat submission.
- Admin live rendering is enabled; unsupported dashboard/books/catalog remain unavailable outside development mock mode. Both portal layouts now recognize explicit mock mode consistently. No backend code, migrations or dependencies were changed.

## Changed files

- `src/app/api/admin/{users,branches}/route.ts` and `[id]/route.ts`: protected handlers.
- `src/services/management/{contracts.ts,management.server.ts}` and existing users/branches service files: verified DTOs, transport, validation and field mapping.
- `src/features/users/hooks/{useUsers,useCreateUser,useUpdateUser,useDeleteUser}.ts`, `users-page.tsx`, `users.schemas.ts`: live CRUD/search/detail and validation errors.
- `src/features/branches/{branches-page.tsx,branches.types.ts,hooks/useBranches.ts}` and `src/features/shared/management-screen.tsx`: live branch integration, shared detail loading, server search and errors.
- Admin layout and dashboard/books/catalog page guards, member layout, `.env.example`: explicit live/mock behavior and configuration.
- `playwright.config.ts`, `tests/fixtures/backend.mjs`, `tests/management-api.spec.ts`: isolated contract fixtures and integration coverage.
- Next.js regenerates `next-env.d.ts` during dev/build; no manual edits were made to it.

## Verification

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run build`: passed.
- `npx playwright test`: initially 50 passed, 1 skipped (live-only UI test), 1 failed due to changed branch required-name message.
- Restored the expected message; `npx playwright test tests/library.spec.ts`: 5 passed, including the failed branch test.
- `$env:BOOKWORM_E2E_LIVE='1'; npx playwright test tests/management-api.spec.ts`: 6 passed. Covers both CRUD contracts, distinct backend pages and pagination validation, backend search, conflict response, response redaction, CSRF checks, member denial, screen add/view/update, blank password omission, delete cancellation and confirmed deletion.
- `git diff --check`: passed.
- Inspected references 05/06 and generated 1440x810 screenshots in `test-results/visual/live-users.png` and `live-branches.png`. Existing monochrome shell/table composition is retained. Screenshots contain fictional fixture data and transient success messages; no pixel-diff or pixel-perfect claim is made.

Tests use an isolated HTTP fixture matching the inspected FastAPI sources, not the real database. A real FastAPI/database smoke test remains outstanding. Backend currently models no linked book/loan branch constraints; frontend defers deletion policy to the backend. Original branding remains the existing approximation. No settings, status toggles, new role fields or unrelated workflows were added.

## Search and pagination follow-up (debounce replaces the earlier throttle)

Changed `src/features/shared/use-search.ts`, every search consumer (users, shared book/branch management, admin catalog, member catalog and inventory), and `src/components/shared/table-pagination.tsx`. Updated user/branch list services, BFF, queries, and branch page to preserve backend pagination metadata and fetch only the requested page. Query keys include page/pageSize/search. The table permits page-size selection, resets on filter changes and recovers when deletion empties the final page. Pending search timers are canceled on unmount; live list requests receive AbortSignal.

The durable preference is recorded in `AGENTS.md`. Backend files and dependencies remain unchanged. Mock-only books/catalog/member tables have debounced search; server pagination for those modules awaits actual backend endpoints. Their current development fixtures remain explicit.

Follow-up validation: `npm run typecheck`, `npm run lint`, and `git diff --check` pass. Live-mode Playwright management tests: 6 pass, including clock-controlled debounce assertions on both live screens, navigation, page bounds, delete cancellation and last-page recovery. Tests use fictional data in an isolated backend-contract fixture, not the real database.

Final follow-up checks: full `npx playwright test` run passed 51 tests, with 3 live-only cases skipped in mock mode. The separate final live run passed all 6 management tests, including switching back to a previous search and resetting to page 1. Production build passed. No real backend/database records were used.
