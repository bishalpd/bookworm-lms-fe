# Mock library screens and client state

Implemented `/admin/catalog`, `/admin/books` and `/admin/branches` using references 02, 03, 04 and 06. Catalog has Borrowed Books / Overdue Borrowers lists, ID search and read-only book details with totals. Borrowed includes all outstanding fixture loans; Overdue filters explicit fixture status. Active tab styling follows the actual selected list, correcting the inconsistent reference highlights. Books and Branches support search, Add, Update, View, cancellation and confirmed Delete through shared Ant Design components and Zod validation. Contact numbers remain strings. Book quantity does not determine availability.

## Preview configuration

At the user's explicit request, the existing behavior is preserved: **`BOOKWORM_DATA_MODE=live` enables the fictional mock administrator preview in development**. Despite the setting's name, it does not connect administrator CRUD to FastAPI. The preview label remains visible. Production still disables this preview. Authentication and role checks remain real and server verified. Playwright uses the same setting with an isolated authentication fixture backend; no production database is used.

Mock Books/Branches records live only in the account-scoped TanStack QueryClient. They survive client navigation while cached, reset on reload or cache eviction, and clear on logout. Catalog is a deterministic fixture query. No mock record is persisted in browser storage, sent to FastAPI, or used as a fallback for a failed live API. Fixture dates and overdue flags are illustrative, not a borrowing policy. Saved-by names are fictional fixture audit information. The backend remains unchanged and has no corresponding module endpoints.

## Zustand ownership and inspection

- `src/stores/app-store.ts` creates an independent vanilla store per Provider, avoiding server singleton state.
- `src/providers/StoreProvider.tsx` supplies the store; components select individual fields with `useAppStore`.
- `user` contains only backend-verified display fields: id, name and role. It is in memory and visible in DevTools. Header identity and all authorization still use the verified server/query data. Browser edits or DevTools time travel cannot grant access.
- `persist` writes only `catalogTab` to the versioned `bookworm-ui` localStorage key. Persisted fields are allowlisted and checked on merge; stored user/role/token values are ignored. Hydration runs after the initial render, before passive identity synchronization, so initial writes do not overwrite saved preferences.
- Logout/session-expiry resets user and tab and clears QueryClient data. No password, access token, email or full backend response is stored in Zustand or its persisted state.
- Install the **Redux DevTools** browser extension, open browser developer tools and select the **BookWorm UI** store. Inspect `user`, `catalogTab` and named actions `user/verified`, `catalog/selectTab`, `session/clear`. The development-only Zustand `devtools` middleware uses this extension; React Developer Tools remains a separate tool for inspecting React components. No custom product debug overlay was added.

The implementation follows Zustand's [Next.js store guidance](https://zustand.docs.pmnd.rs/learn/guides/nextjs.html) and [persist documentation](https://zustand.docs.pmnd.rs/reference/middlewares/persist). Redux DevTools integration is provided by [devtools middleware](https://zustand.docs.pmnd.rs/reference/middlewares/devtools).

## Later API integration

The modular feature entries are `features/books/books-page.tsx`, `features/branches/branches-page.tsx`, `features/catalog/catalog-page.tsx` and their `hooks` directories. `features/shared/management-screen.tsx` shares CRUD presentation; `mocks/library.ts` owns fixtures. Replace the explicit mock hooks with verified DTOs, server-only services and authenticated module Route Handlers as documented in `QUERY_ARCHITECTURE.md`. Keep the central module keys, independent authorization guards and targeted invalidation. Do not infer inventory/deletion/loan business rules from these fixtures.

Visual matching is approximate: existing temporary logo/icon/font limitations remain. Book forms use a compact 280px modal with readable controls; the design-board export suggests smaller typography, so exact raster dimensions were not applied to input text. Mobile adaptations retain scrolling tables and viewport-constrained dialogs. No design-board chrome or selection outlines are rendered.
