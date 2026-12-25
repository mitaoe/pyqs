# MITAoE PYQs

Previous-year question papers for MIT Academy of Engineering. Next.js App Router on Vercel (Hobby), PDFs on Cloudflare R2 behind the worker in `worker/`, catalog data in MongoDB written by `pnpm pyq-gen`.

## How a request is served

- `/` is static. `/papers` is prerendered with the subject list from the catalog.
- `/papers?subject=X` is rewritten in `next.config.ts` to `/papers/[...subject]`, which is prerendered for every subject in `generateStaticParams`. The rewrite only accepts a value that is a single safe path segment (no `/`, `%`, `?`, `#`, `.` or `..`); anything else falls through to the subject list. Another capitalisation of a known subject renders that subject. An unknown subject is a 404 from `src/app/papers/not-found.tsx`, which shows the "not found" toast and returns to the list. Both render once on first visit and are then cached. If `subject` is repeated, the last value wins, because that is the value Next matches against the rewrite.
- In the browser, opening a subject navigates to `/papers/<subject>` (so the router fetches the prerendered page) and `usePublicSubjectUrl` puts `/papers?subject=X` back in the address bar. Links people share keep the original format.
- Catalog pages revalidate daily (`export const revalidate = 86400`), so new subjects and papers show up within a day without a deploy. Each revalidation is one function invocation and one MongoDB query per visited page per day; Vercel does not charge ISR writes when the output is unchanged, so writes only happen when the data changes. Visitors themselves never cause a database read on prerendered pages; the first visit to a `?subject=` value that was not prerendered costs one function invocation, one MongoDB query and one cache entry.
- `/api/papers` is prerendered and keeps the headers it always had: browsers cache it for a week, the CDN for a month, with an ETag from `stats.lastUpdated`.
- `/api/directory` (the tree `/browse` shows) is prerendered and revalidates daily. Its error responses opt out of caching: a failed revalidation keeps the last good tree, and a build that cannot read the tree succeeds and leaves the route dynamic until the next deploy. Tests read `DIRECTORY_FILE` in place of MongoDB.
- `/papers` and `/papers/[...subject]` share `src/app/papers/layout.tsx`, so the page transition and the toaster stay mounted while moving between the list and a subject, as they did before.
- The build reads MongoDB (`generateStaticParams`), so `MONGODB_URI` must be reachable from Vercel's build machines. If it is not, the build fails and the previous deployment keeps serving.
- PDFs go straight from the browser to the storage worker. They never pass through Vercel.

## Where things live

```
src/
  app/                 routes only: layouts, pages, route handlers, providers.tsx
  features/
    catalog/           paper and subject domain: types, pure selectors, metadata
      server/          catalog sources (MongoDB, JSON file) and the cached getters pages call
    subject-index/     /papers: A–Z bar, search box, subject list
    subject-papers/    a subject's papers: toolbar, filters, selection, grid/list, batch download
    downloads/         single and ZIP downloads, IndexedDB PDF cache
    pdf-viewer/        preview dialog (PDF.js viewer served from this site)
    server-status/     paper storage health check and banner
    settings/          theme, cursor, clear cache
    home/              landing hero
    directory-browser/ /browse (developer only, shows the tree `pnpm crawl` stores in MongoDB)
  components/          UI shared across features: layout, animations
  lib/                 framework-free helpers: fetch timeout, storage, MongoDB connection
  config/              site constants and PDF URLs
  models/ types/ utils/SubjectManager.ts config/mappings.ts
                       shared with the ingestion scripts in src/scripts
```

A feature owns its components, hooks and logic. Code used by two features moves to `components/` or `lib/`; domain logic used by several features belongs in `features/catalog`. Route files stay thin and compose features.

`src/scripts`, `src/models`, `src/types/paper.ts`, `src/utils/SubjectManager.ts` and `src/config/mappings.ts` are used by `pnpm crawl` and `pnpm pyq-gen`. Change them only together with the scripts.

## The preview's PDF.js viewer

The site fetches a paper once (`features/downloads/load-pdf.ts`) and hands it to Mozilla's legacy viewer. Download, one selected paper and the ZIP go through the same function, so every paper is read from the offline cache or fetched once, saved, and shared with a load already running. New Tab keeps the paper's own address, so it can be shared and reloaded. `next.config.ts` assembles the viewer into `public/pdfjs/<version>/` (ignored by git) from `vendor/pdfjs-viewer/` and `pdfjs-dist`. `vendor/pdfjs-viewer/` holds what the npm package does not ship, unmodified except that `locale/locale.json` lists English only.

To update PDF.js, bump `pdfjs-dist`, then replace `viewer.html`, `viewer.mjs`, `viewer.css`, `locale/en-US/viewer.ftl` and `LICENSE` with the ones in `pdfjs-<version>-legacy-dist.zip` from the [matching release](https://github.com/mozilla/pdf.js/releases), after checking the zip against the SHA-256 shown there. A unit test fails while the two versions differ.

## The shape of the code

```
 app/            routes: fetch data, pick a screen, nothing else
   |
 screens         home | subject-index | subject-papers | directory-browser
   |
 abilities       pdf-viewer -> downloads (loadPdf, ZIP, offline store)
   |             server-status | settings
   |
 catalog         what a paper is: subjects, facts, labels, filters, search
   |
 lib, config     browser storage, browser history, MongoDB, addresses

 components/     buttons, chips, animations: import no feature
 components/layout   the page shell: may mount settings

 Apart, run by hand:  scripts/pyq-generator + SubjectManager + mappings + data/
                      -> writes the one catalog document the site reads
```

Lint enforces these (`eslint.config.mjs`):

- Imports go down the picture, never up or sideways. The table of which feature may import which is in the lint config.
- Only `features/catalog` reads meaning from a file name, on the server. Screens get each paper with its label and row text from `getSubjectPapers`.
- Only `src/lib/history-entry.ts` touches `window.history`.
- Filled blue comes from `buttonLook` (`components/button.ts`) or the `fill` colour, never a blue shade.

### Entry or visit

State kept in browser history belongs either to one history entry or to a visit, and the difference decides where it goes.

- **Entry:** something Back should undo. An open overlay (filters, preview, selection) is written on the entry it opened, through `useOverlayHistory`, so Back closes it.
- **Visit:** something Back and Forward should keep. Filters and the scroll position of the subject list are saved in `sessionStorage` under an id (`paperVisit`, `listVisit`) that every entry of the visit copies.

A history write must keep the keys already on the entry; the writer does this.

## Free-tier budget

The app is built to stay inside Vercel Hobby and Cloudflare free limits for thousands of students:

- Keep catalog pages static. Do not read `searchParams`, cookies or headers in a catalog page; that makes it dynamic and every visit becomes a function invocation.
- Do not let `<Link>` prefetch long lists on render. Subject buttons prefetch through `useSubjectNavigation` only after the pointer rests on one for 80 ms or it gets keyboard focus, so sweeping the mouse or scrolling on a phone fetches nothing.
- Do not proxy PDFs through Next.js. Requests to the storage worker count against the worker's 100,000 requests per day, so avoid extra ones (no range requests, no polling).

## Commands

```bash
pnpm dev           # http://localhost:3000
pnpm build
pnpm lint          # ESLint + Prettier check
pnpm format
pnpm type-check
pnpm test          # Vitest; set MONGODB_TEST_URI to include the MongoDB contract test
pnpm test:e2e      # Playwright against a production build on :3000
```

Without database access, use a saved catalog: `curl -o catalog.json https://mitaoe-pyqs.vercel.app/api/papers` and run with `CATALOG_FILE=catalog.json`. Tests use `tests/fixtures/catalog.json`, a five-subject slice of real data.

## Conventions

- Prettier owns formatting (100 columns, no semicolons). CI fails on unformatted code, lint errors and warnings, type errors and failing tests.
- No comments that restate what the code does. Name things so they don't need it.
- E2E tests intercept every request that leaves localhost; they must never reach real paper storage.
- Keep the UI pixel-identical unless a change is agreed first.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
