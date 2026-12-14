# Member screens

The requested member dashboard, borrowed/returned catalog and inventory now follow reference boards 07–10 and 14. The existing `/member` prefix and independently guarded pages are retained; no `/user` alias or backend change was introduced.

## Routes and interactions

- `/member/dashboard`: compact icon sidebar, shared authenticated header, two navigation cards, BookWorm brand, reference quote and two-tone borrowed/returned pie with separate legend. The chart uses the current account's mock book counts and updates after acquisition/return. The additional inventory navigation card from board 14 is not inserted into the supplied dashboard.
- `/member/catalog?tab=borrowed`: ID search, owned borrowing records, whole-record return confirmation, cancellation and duplicate-submit protection. Confirming a return updates every book in that record. No partial-return UI was invented.
- `/member/catalog?tab=returned`: historical records, ID search and read-only detail modal. Returned records have no Return action. Tab state comes from the validated internal query parameter, supporting reload, dashboard cards and browser navigation. The reference boards' inconsistent highlighted tabs are corrected to match their content.
- `/member/books`: Library Lane Books, bounded ID/type filtering, availability text, available-only checkboxes, cross-search selection, acquisition confirmation, cart removal and synchronized totals. Empty selection disables confirmation. Cancel closes without acquiring and preserves the selection. Only successful confirmation clears the cart.

The narrow black vertical BOOK WORM strip appears only alongside catalog/inventory tables. Tables scroll inside their panels on small screens; dashboard content stacks and modals stay within the viewport. These mobile adaptations are implementation decisions because complete mobile references were not supplied.

## Explicit mock boundary

As previously requested by the user, `BOOKWORM_DATA_MODE=live` retains the existing **development mock preview** behavior, despite its name. Member and administrator layouts use that same setting. Production disables the preview and shows an API-unavailable state within the authenticated shell. Authentication and role routing still use the real server-side cookie/current-user services. FastAPI still has no inventory, borrowing, return or dashboard contracts; this phase does not pretend to call those APIs.

`mocks/member-library.ts` creates an independent fictional library snapshot for each verified member ID. Current fixture loans use eight distinct borrowed items across four records, with five historical returned records; twelve inventory rows provide both availability states. Counts and row totals are consistent rather than repeating fake IDs to fill tables. Historical dates are fixture values. New mock loan IDs are allocated only upon confirmation, never shown as a created record beforehand. The pre-confirmation ID is `—`.

There is no verified borrowing duration. New mock acquisitions therefore show **Not available in preview** for the due date; no duration or due-date business rule is invented. Existing fixture dates and whole-record returns are illustrative workflow assumptions awaiting backend contracts.

The mock mutation validates current cached availability and rejects empty/missing/unavailable selections. Return validates both ownership and current borrowing status. Commits are synchronous within a single browser QueryClient, so repeated calls recheck the latest state. This does not simulate cross-browser concurrency or replace backend transactions. Live integration must enforce those rules server-side and handle availability conflicts.

## State ownership and integration points

- `features/member/hooks/useMemberLibrary.ts`: account/source-scoped QueryClient snapshot, using centralized borrowing keys; no module-level mutable server state. Mock operations update that snapshot and invalidate related borrowing/catalog lists, inventory lists and dashboard statistics. Screens share this snapshot, avoiding stale counts. Records reset after reload/cache eviction/logout.
- `stores/app-store.ts`: `memberCart` contains only the owner ID and selected IDs in memory, with named toggle/remove/clear DevTools actions. Account switching, logout and auth expiry clear the cart. Existing persistence continues to allowlist only the admin Catalog tab; cart, user identity and tokens are excluded.
- `components/layout/member-shell.tsx`: MemberSidebar, MemberShell and MemberBrandedArea. Shared header receives safe backend-verified identity. All three route pages independently call `requireRole("member")`.
- `components/shared/loan-details.tsx`: reusable table, summary and accessible modal, also reused by administrator details.
- `features/member/member-*.tsx` and `member.css`: presentation and reference-specific geometry.

For live integration replace the mock hook with verified module DTOs, server-only services and explicit authenticated BFF Route Handlers using the existing HTTP infrastructure. Server authorization, ownership, due dates, availability and transaction handling remain authoritative. Follow `QUERY_ARCHITECTURE.md`; do not send Zustand identity or trust browser role values.

Existing logo/font/icon approximations remain. No new brand asset or dependency was added. Comparisons exclude the surrounding design-board canvas, captions and selection outlines. Generated comparisons are review artifacts, not approved baselines.
