# Member book browsing and acquisition

`/member/books` uses live APIs when `BOOKWORM_DATA_MODE=live`; set the private `BACKEND_API_URL` to the FastAPI origin and sign in as a member. Explicit development mock mode retains the previous preview. No backend changes or dependencies are required.

## Delivered behavior

The supplied member borrow image is saved at `../references/16-member-borrow-dashboard.png`. The live page follows its white panel, compact black sidebar, available-book heading, horizontal filter row, book/author rows, copy counts, cart checkboxes and acquire footer. Library and category selectors search remotely with a 350 ms debounce and load subsequent backend pages on demand. Book search also debounces for 350 ms. Book lists send branch_id, category_id, search, page and page_size to the backend and use its totals. Filters and page-size changes reset to page 1.

Members explicitly choose a library before browsing. Search and category changes preserve selected title IDs and book metadata across result pages. Changing libraries clears selections because one borrowing belongs to one branch. Unavailable titles cannot be newly selected; selected titles can still be removed if availability changes. There is one selection per title, up to the backend request limit of 100; the backend enforces the member's actual borrowing policy and allocates physical copies transactionally.

Acquire List and ACQUIRE open the shared confirmation modal. Remove and cancel do not create a borrowing. Confirmation sends only branch_id and unique book_ids, prevents duplicate submissions, preserves selection on failure, displays backend conflict/limit messages and refreshes inventory. Success clears selection, invalidates inventory/borrowing/catalog/dashboard queries, and shows the actual server borrowing number and due date. Before submission those values are explicitly marked Assigned on confirmation. No borrowing duration or sample identity is invented.

The desktop table scrolls within its panel on small screens; filters and footer stack. Screen-reader labels, visible focus, named controls, modal focus behavior and error/retry states remain available. The live page uses the new image's layout; the legacy right branding strip stays in the older preview only. Existing original-logo/font limitations remain; this is an inspired implementation, not a pixel-perfect claim.

## Verified contracts and security

- GET `/api/v1/branches`: active libraries with server search/page/page_size.
- GET `/api/v1/categories`: active categories with server search/page/page_size.
- GET `/api/v1/books`: branch-scoped inventory with category/search/page filters and available_quantity/is_available.
- POST `/api/v1/borrowings`: branch_id and unique book_ids; actual member identity comes from backend authentication.

Same-origin `/api/member/branches`, `/categories`, `/books` and `/borrowings` handlers validate the current backend identity and require member role. State-changing requests require matching Origin/Host. HttpOnly JWTs stay on the server, targets are fixed, unknown response properties are stripped, and responses are private/no-store. Borrowing responses must match the authenticated member and requested branch. No mock fallback occurs on a live API failure. Member catalog lists and returns are now integrated with the updated backend; see `MEMBER_CATALOG_API.md`.

## Changed files for this request

- `src/features/member/inventory/`: live screen, debounced/paged filter selectors, inventory query/mutation hooks and borrowing schemas.
- `src/services/member/`: browser client and authenticated server operations.
- `src/app/api/member/{books,branches,categories,borrowings}/route.ts`: fixed member handlers.
- `src/features/member/member-inventory.tsx`: live/explicit-mock selection.
- `src/features/member/member.css`: image-inspired layout and responsive containment.
- `src/app/(member)/member/layout.tsx`: allow live member inventory to render; the member dashboard is now integrated as described in `MEMBER_DASHBOARD_API.md`; catalog integration is described in `MEMBER_CATALOG_API.md`.
- `tests/member-inventory-api.spec.ts`, `tests/fixtures/member-inventory.mjs`, `tests/fixtures/backend.mjs`: isolated fictional contracts, browser flows, security and failure tests.
- `tests/books-api.spec.ts`: corrected selectors for the existing author/category dropdown regression test from the interrupted admin integration.
- `../references/16-member-borrow-dashboard.png`: supplied reference image.

Existing uncommitted admin integration files and backend edits were present at task start. The member implementation reuses their safe book DTO schema. Generated `next-env.d.ts` is restored to its starting contents after verification.

## Validation

The member live integration tests passed (4/4): backend filters/pages/validation/security, cart persistence and clearing, cancellation/removal, conflict and retry, repeated synchronous confirmation clicks, server receipt, inventory refresh, debounce, selector pagination, empty states, failed-read retry, desktop and mobile overflow. Tests use isolated fictional HTTP fixtures; no real database records were read or mutated. Type checking and lint passed. Final verification results are below.

Final verification commands and results:

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `git diff --check`: passed.
- `$env:BOOKWORM_E2E_LIVE='1'; npx playwright test tests/books-api.spec.ts tests/member-inventory-api.spec.ts tests/management-api.spec.ts`: 12 passed.
- `npx playwright test`: 53 passed, 7 skipped because their live-only cases run separately above.
- `npm run build`: passed, including all four `/api/member/*` handlers.
- Backend source/config hashes match the starting snapshot. Generated `next-env.d.ts` restored to its starting content.

Visual review: inspected the supplied image and a full-page rendered capture at a 1440x810 browser viewport. Preserved the panel/filter/table/footer composition, using the existing Montserrat typography and brand approximation. Data rows and pagination follow the backend rather than fixed screenshot sample counts. `artifacts/member-books-desktop.png` contains the fictional fixture capture; no design baseline was approved and no pixel-perfect comparison is claimed. The live test checks no horizontal overflow at desktop and 390px viewport width; the table itself scrolls horizontally on smaller screens.

A real FastAPI/database smoke test remains outstanding. Activate live mode, restart Next.js and use an actual member account to verify deployment connectivity. No production records were used by the automated tests.
