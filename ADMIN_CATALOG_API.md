# Admin catalog API integration

The admin catalog now uses the existing borrowing APIs in live mode. Configure `BOOKWORM_DATA_MODE=live` and the existing server-only `BACKEND_API_URL`. Development mock mode remains explicit.

## Contracts and behavior

- Borrowed Books: `GET /api/v1/borrowings`, using backend `page`, `page_size`, and optional `search`. This tab follows the backend default: all borrowing history, including partially and fully returned records. Amount displays `total_books`.
- Overdue Borrowers: `GET /api/v1/borrowings/overdue`. Because this endpoint has no search parameter, searched overdue lists use `GET /api/v1/borrowings` with `overdue_only=true` and `search`. Classification and pagination remain entirely on the backend.
- Details: `GET /api/v1/borrowings/{id}`. Shows every item in the record, actual member/branch identity, and actual due date. No return or delete actions are exposed.
- Searches debounce for 350 ms. Search/tab changes reset the page. Requests support cancellation; page sizes and totals come from the backend. Existing selected-tab persistence is preserved.
- Same-origin GET handlers at `/api/admin/catalog` and `/api/admin/catalog/{id}` verify admin identity, attach credentials server-side, validate queries/responses, and return private responses. Lists/details support loading, empty, failure, and retry states.

## Changed files

- Admin catalog page and feature wrapper; new live catalog component and query hook.
- Catalog browser/server services and two admin API handlers.
- Scoped catalog modal styles in `src/features/shared/library.css`.
- Admin catalog fixture/test, fixture router registration, and shared fixture record accessor.
- Screenshots: `artifacts/admin-catalog-overdue.png`, `artifacts/admin-catalog-detail.png`.

## Verification

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `BOOKWORM_E2E_LIVE=1 npx playwright test tests/admin-catalog-api.spec.ts` (PowerShell environment syntax): 3 passed. Covers authorization, server pages, searched overdue rules, historical details, debounce, failures/retry, and desktop/mobile interactions.
- `npx playwright test`: 56 passed, 13 intentionally skipped live-only tests.
- `npm run build`: passed.
- `git diff --check`: passed.
- Backend file hashes match the pre-change snapshot; no backend code or dependencies changed. Generated `next-env.d.ts` restored.

References 02 and 03 guided the existing monochrome table/tab/detail layout. Saved screenshots support review; exact visual parity is not claimed. Tests use a fictional backend fixture rather than a deployed database. Branding/font fidelity inherits the existing application assets.
