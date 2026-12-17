# Admin dashboard integration

Live mode now connects `/admin/dashboard` to the existing `GET /api/v1/dashboard/admin` API through the authenticated, private `GET /api/admin/dashboard` handler. Existing `BOOKWORM_DATA_MODE=live` and server-only `BACKEND_API_URL` configuration apply. Explicit development mock mode remains supported.

## Mapping and behavior

- Total User Base uses `summary.total_users` (active users).
- Total Book Count uses `summary.total_books` (active titles, not physical copies).
- Branch Count uses `summary.total_branches` (active branches).
- The chart uses `currently_borrowed_books` and `total_returned_books`, matching backend percentage definitions. Its live legend explicitly says Currently Borrowed Books. Counts are shown without artificial zero padding.
- Admins, overdue records, and branch previews use the corresponding response arrays and stable IDs. Admin status reflects `is_active`. Overdue status comes from the backend.
- Preview limits default to five. The proxy validates `overdue_limit`, `admin_limit`, and `branch_limit` against the backend range 1?50. This endpoint provides bounded lists without pagination; full management/catalog tables retain backend pagination.
- Trailing icons remain noninteractive pending a specified navigation action. No fake refresh or mutation is added.
- Typed responses strip unknown fields. Admin authorization is verified on each request; credentials remain server-side. Requests support cancellation. Account/source scoped query keys reuse existing dashboard invalidation after management mutations.
- Loading, failure/retry, empty lists, and a zero-data chart are supported. API failures never fall back to mock data.

## Changed files

- `src/features/dashboard/dashboard.tsx`: live data rendering while retaining explicit mock implementation and shared chart/list/stat components.
- `src/features/dashboard/dashboard.contracts.ts`, `use-admin-dashboard.ts`: response validation and query.
- `src/services/dashboard/dashboard.api.ts`, `dashboard.server.ts`: browser and backend integration.
- `src/app/api/admin/dashboard/route.ts`, `src/app/(admin)/admin/dashboard/page.tsx`: protected endpoint and enabled live page.
- `tests/admin-dashboard-api.spec.ts`, `tests/fixtures/admin-dashboard.mjs`, fixture server registration: fictional API and live-screen coverage.
- `artifacts/admin-dashboard-live.png`: desktop review screenshot.

Reference `01-admin-dashboard.webp` was inspected. The implementation preserves the existing three-column monochrome layout; screenshot review does not establish exact visual parity. Existing logo/font approximations are inherited. Tests use a fictional backend fixture rather than a deployed database.

## Verification

- `npm run typecheck`: passed.
- `npm run lint`: passed without warnings.
- `npx playwright test`: 57 passed, 14 live-only tests skipped.
- `$env:BOOKWORM_E2E_LIVE='1'; npx playwright test tests/admin-dashboard-api.spec.ts`: 2 passed, covering authorization, validated limits, stripped fields, live metrics/statuses, retry, empty data, and narrow viewport overflow.
- `npm run build`: passed.
- `git diff --check`: passed.
- Backend hashes match the snapshot taken before this task, preserving the existing user edits to dashboard router/schema/service. No backend or dependency changes. Generated `next-env.d.ts` restored.
