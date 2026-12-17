# Live member catalog

Set `BOOKWORM_DATA_MODE=live` and the private `BACKEND_API_URL` to the FastAPI origin, restart Next.js and sign in as a member. `/member/catalog?tab=borrowed` and `?tab=returned` now use live data. Explicit development mock mode retains the existing preview. Backend files, dependencies and database contracts were not changed.

## Behavior and verified APIs

- Lists use GET `/api/v1/borrowings/me` with backend `page`/`page_size`. Borrowed Books sets `outstanding_only=true`; Returned Books sets `has_returns=true`. A partially returned record appears in both tabs, showing the relevant outstanding/returned quantity. No all-page downloads or client-side pagination are used.
- GET `/api/v1/borrowings/{id}` supplies fresh, ownership-checked details. The confirmation includes only outstanding items; returned details include only returned items, their real return timestamps and receiver identities. Category comes from the nested backend book data, with an explicit Not available fallback for older responses.
- POST `/api/v1/borrowings/{id}/return` receives unique `item_ids`, not title IDs or an invented whole-loan operation. All outstanding items are selected initially; members may select a subset for partial return. Empty selections disable submission. Cancel makes no mutation, duplicate synchronous clicks are blocked, failed submissions retain selection, and conflicts are shown without fake success.
- Successful returns invalidate both catalog lists, borrowing details, inventory and dashboard statistics. The current page recovers when the final record leaves it. Returned records have a read-only CLOSE action; already returned items cannot be submitted again.
- Lists and detail dialogs display actual backend dates and IDs. For a partially returned record, returned Date & Time uses the latest real item return timestamp; the backend overdue flag drives overdue text. IDs/counts are displayed without fabricated zero padding.

## Search integration gap handled in the frontend

The current `/borrowings/me` router declares `search` but does not pass it into `get_borrowings`. To honor the reference's Search by ID without modifying backend code or silently filtering a single page, the BFF performs exact numeric ID lookup through the existing member-authorized detail endpoint. Missing or foreign IDs produce an empty search result. Nonnumeric terms receive an explicit validation message. Numeric search is debounced for 350 ms; it finds owned records across all pages and checks the chosen tab's outstanding/returned counts. Search and page-size changes reset to page 1.

## Security

Same-origin `/api/member/borrowings` GET, `/[id]` GET and `/[id]/return` POST handlers validate current identity with the backend and require member role. Returns check request Origin/Host, reject unknown payload fields, and verify ownership and current item eligibility before forwarding. Backend transactions remain authoritative for concurrent returns. Response identity is checked again; data belonging to another account is never returned. JWTs stay in the existing HttpOnly cookie and server HTTP client. Fixed backend targets, private/no-store responses, typed parsing, cancellation for reads and account-scoped query keys reuse the established architecture.

## Files changed for this task

- `src/features/member/catalog/{catalog.contracts.ts,use-member-catalog.ts,live-member-catalog.tsx}`: DTOs, queries/mutation and live UI.
- `src/services/member/{catalog.server.ts,catalog.api.ts}`: protected backend integration and browser transport.
- `src/app/api/member/borrowings/route.ts`, `[id]/route.ts`, `[id]/return/route.ts`: list/detail/return handlers; existing acquisition POST is retained.
- `src/features/member/member-catalog.tsx`: live/explicit-mock selection.
- `src/app/(member)/member/catalog/page.tsx`: enable live catalog rendering.
- `src/features/member/inventory/inventory.contracts.ts`: preserve optional nested category metadata in the shared borrowing DTO.
- `src/features/member/member.css`: responsive catalog detail/summary styling.
- `tests/member-catalog-api.spec.ts`, `tests/fixtures/member-catalog.mjs`, `tests/fixtures/member-inventory.mjs`, `tests/fixtures/backend.mjs`: fictional catalog and connected acquisition/return fixtures, ownership and browser tests.

## Validation and limits

Inspected references 08/09 before implementation and reviewed `artifacts/member-catalog-borrowed.png` against their tab/table/right-strip composition. Existing brand/font approximations remain. The capture uses fictional data and may include transient success messages; no pixel-perfect or approved baseline claim is made. A 390px browser check covers the return dialog and horizontal overflow.

The live catalog/inventory integration command passed 7 tests, covering backend pagination, exact global ID search, authorization/ownership, full and partial returns, partial-record visibility in both tabs, cancellation, duplicate clicks, conflicts, read failures/retry, debounce, mobile dialog behavior and inventory regressions. Automated tests use an isolated HTTP fixture, never production or real database records. A real FastAPI/database smoke test remains outstanding. Final full-suite/build results are recorded below.

Final commands and results:

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `git diff --check`: passed.
- `$env:BOOKWORM_E2E_LIVE='1'; npx playwright test tests/member-catalog-api.spec.ts tests/member-inventory-api.spec.ts`: 7 passed.
- `npx playwright test`: 54 passed, 9 live-only cases skipped in the default mock-mode suite. The new catalog/inventory live cases were verified by the command above; other existing live-only admin cases were not rerun in this task.
- `npm run build`: passed, including the live catalog page and list/detail/return route handlers.
- Backend content hashes match the starting snapshot. The generated `next-env.d.ts` was restored to its starting contents.

No backend fixes or database changes were made. Full and partial returns are implemented against the member-authorized return endpoint currently present in the backend. A real database smoke test remains outstanding; all automated tests use fictional fixture records.
