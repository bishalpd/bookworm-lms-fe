<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Persistent user preferences (2026-12-15)
- Debounce every search using the shared 350 ms search hook (apply only after typing pauses; no leading request); keep typing immediate, cancel pending timers on unmount, and pass AbortSignal to API queries.
- Paginate live tables through backend `page`/`page_size` requests and server totals. Never fetch all pages or slice a live dataset in the frontend. Reset to page 1 when search/page size changes and recover after deletion empties a page.
- Do not change backend files. Modules without backend endpoints remain explicitly mocked/unavailable; wire their pagination when real endpoints exist.
