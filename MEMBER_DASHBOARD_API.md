# Member dashboard API integration

`/member/dashboard` now uses GET `/api/v1/dashboard/member` when `BOOKWORM_DATA_MODE=live`. Configure the private `BACKEND_API_URL` with the FastAPI origin and sign in as a member. Explicit development mock mode retains the previous fixture dashboard; live failures never fall back to mock counts.

## Metrics and behavior

The new API response is validated as the nine fields declared in the inspected backend schema: lifetime borrowed books, currently borrowed books, returned books, overdue books, borrowing transactions, maximum borrowing allowance, remaining allowance, and borrowed/returned percentages.

The existing two-segment pie uses `currently_borrowed_books` and `total_returned_books`. `total_borrowed_books` includes returned items throughout history, so using that lifetime total as a separate slice would double-count them. The live legend labels the borrowed slice Currently Borrowed Books and displays both real counts. The SVG computes its geometry from those disjoint backend counts; no paginated borrowing lists are downloaded to calculate totals. The remaining API fields are typed and available without inventing extra cards absent from reference 07.

The navigation cards, BookWorm logo, quote and existing desktop/member shell remain in place. Cards open the appropriate live catalog tab. Loading, error/retry and neutral zero-data chart states are supported. The chart exposes actual counts in its accessible name. The query uses the established account-scoped `dashboard.statistics` key, which existing acquisition and return success handlers invalidate. Backend policy values are not hardcoded in the frontend.

## Security and files

- `src/features/member/dashboard/dashboard.contracts.ts`: response DTO/schema with nonnegative integer counts and bounded percentages.
- `src/features/member/dashboard/use-member-dashboard.ts`: member/account-scoped query, read cancellation and safe cache metadata.
- `src/services/member/dashboard.server.ts` and `dashboard.api.ts`: authenticated server and same-origin browser transport.
- `src/app/api/member/dashboard/route.ts`: member-only GET handler; validates current backend identity, sends the HttpOnly bearer token only server-side, fixes the backend target and returns private/no-store JSON with unexpected fields stripped.
- `src/features/member/member-dashboard.tsx`: live/explicit-mock data sources share the existing reference layout.
- `src/features/dashboard/dashboard.tsx`: optional live legend label/counts; admin and mock defaults retain their prior behavior.
- `src/app/(member)/member/dashboard/page.tsx`: enable live rendering behind the existing role guard.
- `tests/member-dashboard-api.spec.ts`, `tests/fixtures/member-dashboard.mjs`, `tests/fixtures/member-catalog.mjs`, `tests/fixtures/backend.mjs`: isolated aggregate fixture and integration/regression coverage.

No backend source, database schema or dependencies were changed.

## Verification

The live dashboard integration run passed all 3 tests. Coverage includes own-account aggregates, ignored foreign identity parameters, admin/unauthenticated denial, safe response fields, correct book-vs-transaction counts, refresh after partial return and acquisition through the real frontend flows, catalog navigation, 390px layout, server failure/retry, zero-data accounts and rejected malformed/negative metric data.

Inspected reference 07 and the rendered `artifacts/member-dashboard-desktop.png` at 1440x810. Existing composition is retained; chart proportions reflect API fixture data rather than screenshot sample proportions. Original branding/font approximations remain. No pixel-perfect or approved-baseline claim is made.

Tests use fictional records in an isolated HTTP backend fixture. A real FastAPI/database smoke test remains outstanding. Final type/lint/regression/build and backend-integrity results are recorded below.

Final verification:

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `git diff --check`: passed.
- `$env:BOOKWORM_E2E_LIVE='1'; npx playwright test tests/member-dashboard-api.spec.ts`: 3 passed.
- `npx playwright test`: 55 passed, 11 live-only cases skipped in the default mock-mode run. The new dashboard live cases were exercised separately above; existing other live-only modules were not rerun in this task.
- `npm run build`: passed, including `/api/member/dashboard` and the enabled live dashboard page.
- Backend content hashes match the resumed task's starting snapshot. Generated `next-env.d.ts` restored to its starting content.

The integration is ready for a real FastAPI/database smoke test with a member account. Automated checks did not use production records or a real database.
