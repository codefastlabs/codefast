# Which TanStack libraries beyond Start and Router should the docs sites adopt?

**Status:** Adopt (reviewed 2026-12-08) — a narrow set: Devtools in development and Table only for the `@codefast/ui`
data-table demo; don't adopt the rest. Hotkeys waits until the sites have shortcuts beyond ⌘K.

- The sites are prerendered or ISR-cached, and every data source in the design (benchmark result data and
  `packages/<pkg>/docs/`) is read at build time by a route loader, so no client-side data layer (Query, DB, Store) has
  work to do [inference].
- Catalog filtering is URL state, and appearance and consent already have owners (`@codefast/theme`,
  `@codefast/tracking`), so Form, Store, Pacer and Virtual would serve no feature in the design [inference].
- Hotkeys covers behaviour plain React lacks (platform `Mod`, sequences, input and ARIA-widget safety, display labels),
  but the design's only shortcut is ⌘K, which one `keydown` listener handles, and Hotkeys is **beta** and needs one
  prerender rule, so it waits until the shortcut set grows ([Hotkeys](#hotkeys)) [docs] [inference].
- Devtools costs nothing in production (its Vite plugin strips every import from the build) and gives the Router panel
  for debugging loaders and prerender in development, so it earns its place in each new site even though it is **alpha**
  ([Devtools](#devtools)) [docs].
- Charts is stable 1.x, server-renders SVG that hydrates in place, and themes via `currentColor` and CSS variables; it
  competes with `@codefast/ui`'s Recharts-based `Chart`. The sites draw charts with ui's `Chart` only; TanStack Charts
  reaches them as ui's future engine, not as a site dependency ([Charts](#charts)) [docs].
- Markdown is not adopted: docs pages are guarded MDX compiled by `@mdx-js/rollup`
  ([mdx-docs-on-tanstack-start.md](mdx-docs-on-tanstack-start.md)), which owns that verdict. Highlight is not needed
  while Shiki runs at build time and ships no client JavaScript ([Markdown and Highlight](#markdown-and-highlight))
  [inference].

## Scope and method

Start and Router are covered by a separate note. The library list comes from `https://tanstack.com/llms.txt` and
`https://tanstack.com/api/data/libraries`, which list Start, Router, Redact, Query, DB, Store, AI, Table, Charts, Form,
Hotkeys, Markdown, Highlight, Virtual, Pacer, Devtools, Config, CLI, Intent and Oracles [docs]. Ranger is **not** in
either list, though its docs still resolve [docs]. Versions below are `npm view @tanstack/<pkg> version` [measured];
stability is the library's own docs banner or its major version [docs].

Bundle cost is measured, not quoted: each entry below was bundled alone with esbuild 0.28.2
(`--bundle --minify --format=esm --platform=browser`, `NODE_ENV=production`, `react`, `react-dom`, `react/jsx-runtime`
and `use-sync-external-store` external) and gzipped with `gzip -9`, in a scratch directory outside the repo. The figures
are library-only cost for a minimal realistic use, not a whole-app delta [measured].

| Entry (minimal use)                                | Min bytes | Gzip bytes |
| -------------------------------------------------- | --------: | ---------: |
| `@tanstack/react-query` (provider + useQuery)      |    33,626 |     10,162 |
| `@tanstack/react-table` basic `useTable`           |    27,196 |      8,804 |
| `@tanstack/react-table` + sorting                  |    34,971 |     11,441 |
| `@tanstack/react-virtual` `useVirtualizer`         |    39,691 |     11,656 |
| `@tanstack/react-form` one field                   |    60,018 |     15,444 |
| `@tanstack/react-store` `useSelector`              |     4,671 |      1,881 |
| `@tanstack/react-pacer` `useDebouncedValue`        |     8,253 |      3,211 |
| `@tanstack/pacer-lite` `liteDebounce`              |     1,070 |        385 |
| `@tanstack/react-hotkeys` `useHotkey` + label      |    37,015 |     13,483 |
| `@tanstack/charts` React bar + tooltip             |   118,683 |     42,163 |
| `recharts` bar chart (for comparison)              |   429,405 |    125,491 |
| `@tanstack/markdown/react` `<Markdown>`            |    17,666 |      7,033 |
| `@tanstack/highlight` core + css/json/shell/ts/tsx |    12,343 |      5,152 |

## Per-library verdicts

| Library                      | Version (npm)                 | Stability                 | Design feature it could serve          | Verdict                |
| ---------------------------- | ----------------------------- | ------------------------- | -------------------------------------- | ---------------------- |
| Hotkeys                      | react-hotkeys 0.35.0          | Beta                      | Keyboard shortcuts, ⌘K palette trigger | Wait (beyond ⌘K)       |
| Charts                       | charts 1.5.0                  | Stable 1.x                | Benchmark charts                       | Via ui `Chart` only    |
| Devtools                     | react-devtools 0.10.15        | Alpha                     | Development only                       | Adopt in development   |
| Table                        | react-table 9.3.1             | Stable v9                 | ui data-table demo; benchmark tables   | Keep for the demo only |
| Markdown                     | markdown 1.2.1                | Stable 1.x                | Docs pages, TOC                        | Don't adopt; MDX note  |
| Highlight                    | highlight 1.2.12              | Stable 1.x                | Client-side code highlighting          | Wait                   |
| Query                        | react-query 5.108.6           | Stable v5                 | None needed                            | Don't adopt            |
| Virtual                      | react-virtual 3.14.32         | Stable v3                 | None needed                            | Don't adopt            |
| Form                         | react-form 1.33.6             | Stable v1                 | None (no forms)                        | Don't adopt            |
| Store                        | react-store 0.11.4            | v0                        | None (theme/tracking own that state)   | Don't adopt directly   |
| Pacer                        | react-pacer 0.24.1            | Beta                      | Search debounce (not needed)           | Don't adopt            |
| DB                           | react-db 1.0.0-rc.1.7         | Release candidate         | None                                   | Don't adopt            |
| AI                           | ai 1.11.0, ai-react 1.3.0     | Stable v1                 | None in the design                     | Don't adopt            |
| Redact                       | redact 0.3.1                  | v0                        | Runtime swap for React                 | Don't adopt            |
| Ranger                       | react-ranger 0.0.5            | Unlisted; React peer ≤ 18 | None (ui has Slider)                   | Don't adopt            |
| Config, CLI, Intent, Oracles | 0.22.2, 0.72.16, 0.5.7, 0.0.1 | v0                        | Repo tooling, not site features        | Out of scope           |

### Hotkeys

- **Serves:** the keyboard-shortcuts feature and the ⌘K trigger for the command palette (`@codefast/ui`'s `command`,
  built on cmdk, stays the palette UI). `useHotkey("Mod+K", …)` maps to ⌘ on macOS and Ctrl elsewhere and still fires
  inside text fields; `useHotkeys` registers arrays and multi-key sequences; `useFormatForDisplay` renders `<kbd>`
  labels; it stops global shortcuts from hijacking keys inside buttons, menus, tabs and grids, and offers
  `suspendCharacterKeys` for WCAG 2.1.4 [docs].
- **Needed?** Not yet. The design's one shortcut is ⌘K, and for ⌘K alone one `keydown` listener is enough. Hotkeys pays
  off once the set goes beyond ⌘K and Escape (sequences such as `g d`, a shortcut help sheet from `useAppHotkeyList`)
  [inference].
- **Stability:** the overview states it is **beta** and its API may still change; `react-hotkeys` 0.35.0 depends on
  `@tanstack/hotkeys` 0.47.0, so minors may break — pin exact [docs] [measured].
- **React 19 / SSR:** peers `react >=18` [measured]. Prerendered pages have no request headers, so labels render the
  Linux form (`Ctrl+K`) until hydration, then switch; the documented fix is a client-only wrapper with a fixed-width
  fallback [docs].
- **Start integration:** the documented Start example reads `user-agent` through `createIsomorphicFn` in the root route
  [docs]. **Do not use it here:** on prerendered HTML it bakes the build's platform into the page for every visitor;
  Hotkeys' own docs warn that UA-personalized HTML must not share a CDN cache entry [docs] [inference].
- **Cost:** 13,483 bytes gzip for `useHotkey` plus a label [measured]. A `@tanstack/react-hotkeys-devtools` 0.14.36
  panel plugs into Devtools [measured].

### Charts

- **Serves:** benchmark charts, drawn from the benchmarks' structured result data, never from `RESULTS.md`; its format
  belongs to the benchmark suites, which are being reworked separately. Marks, scales and tooltip are declared once
  (`defineChart`) and rendered with `<Chart>` from `@tanstack/charts/react`; install only `@tanstack/charts`, not the
  separately published `@tanstack/react-charts` [docs].
- **Stability:** 1.x carries a stable compatibility contract (breaking changes need a major); 1.0.0 was published
  2026-10-03, 1.5.0 is latest [docs] [measured].
- **React 19 / SSR:** the React adapter supports React and React DOM 18 or 19; it server-renders SVG and the browser
  hydrates and adopts the existing surface, so a prerendered benchmark page shows the chart before JavaScript runs. The
  server cannot measure, so give `width`/`height`, or `initialWidth` with `height` or `aspectRatio`; keep definitions
  deterministic (no `window`, time, random; pass locale formatters explicitly) [docs]. All framework peers are optional,
  so pnpm installs none of Vue, Svelte, Angular and the rest [measured].
- **Theme fit:** colours inherit `currentColor` and `--ts-chart-*` CSS variables, which matches `@codefast/theme`
  switching light and dark without JavaScript [docs] [inference].
- **Cost:** 42,163 bytes gzip for a bar chart with tooltip, against 125,491 for the same chart in Recharts 3.11.3, the
  engine behind `@codefast/ui`'s `chart` [measured]. TanStack's own controlled comparison reports the same ordering
  [docs].
- **Where it lands:** the sites use `@codefast/ui`'s `Chart` for every chart and never import TanStack Charts
  themselves. The owner plans to move ui's `Chart` from Recharts to TanStack Charts, so the bytes and server-rendered
  SVG above reach the sites through ui. Until that ships, whether Recharts' `ResponsiveContainer` paints anything in
  prerendered HTML is unverified [inference].

### Devtools

- **Serves:** development of each site. `@tanstack/devtools-vite` 0.8.7 and `@tanstack/react-devtools` 0.10.15 (catalog
  pins equal npm latest) mount the Router panel from the root route, which shows matched routes, loader data and search
  params, the parts of a prerendered docs site most likely to go wrong [source] [measured] [inference].
- **Stability:** the overview states **alpha** [docs]. The Vite plugin's `removeDevtoolsOnBuild` defaults to true and
  replaces every devtools import with an empty module in production builds, so prod cost is zero [docs].
- Dev extras: source inspector (`data-tsd-source` attributes injected in dev), console piping between server and
  browser, and a plugin marketplace [docs]. Hotkeys ships its own panel; Query/Form/Pacer panels only if those libraries
  are ever adopted [inference]. The devtools reach `solid-js` as a peer, already held by the `solid-js@<1.9.17` override
  in `pnpm-workspace.yaml` [source].

### Table

- Pinned at `^9.3.1` (npm latest 9.3.1) and used by the `data-table` demo, which documents building a data table on ui's
  `table` component [source] [measured]. Keep it in that demo, in `packages/ui/docs/demos/`: the demo is content about
  ui, not site infrastructure [inference].
- **Benchmark result tables:** don't use it. Today's result data is a few kilobytes with one row per competitor,
  rendered once at build time; plain JSX over ui's `Table` costs nothing on the client, while Table adds 8,804 bytes
  gzip basic or 11,441 with sorting [measured] [inference].
- **ui catalog filter:** a card grid filtered by a search param with an empty state is not a table [inference].
- v9 is the first Table compatible with the React Compiler; under the compiler, nested components that receive only
  Table objects need a `Subscribe` boundary [docs]. Peer `react >=18`; depends on `@tanstack/react-store` [measured].

### Markdown and Highlight

- **Serves:** docs pages, their TOC, and code blocks. Markdown's docs preset collects headings into `document.headings`
  for a TOC and adds callouts, tabs and package-manager blocks; it targets a documented syntax profile (tables, task
  lists, footnotes, strikethrough) rather than full CommonMark/GFM, has no runtime dependencies, and its 1.x contract is
  tested on React 18 and 19 with SSR and hydration [docs]. Highlight is synchronous and isomorphic (no WASM, no async
  init), emits one class-based tree with light and dark as CSS variable sets, and ships per-language subpaths (`yaml`,
  `diff`, `mermaid` among them; no separate `jsonc`) [docs] [measured].
- **Markdown:** not adopted. Docs pages are guarded MDX compiled by `@mdx-js/rollup`, with Shiki at build time
  ([mdx-docs-on-tanstack-start.md](mdx-docs-on-tanstack-start.md)) [inference].
- **Highlight:** not needed while Shiki runs in the build, because the client receives HTML and pays nothing for it
  [source]. Highlight trades Shiki's TextMate accuracy for size and synchronous output — its docs say so plainly [docs].
  It wins once code must be highlighted in the browser (a demo whose source changes with its controls), where a
  five-language registry is 5,152 bytes gzip [measured]. Verdict: Wait.

### Don't adopt

- **Query.** Stable v5, peers `react ^18 || ^19`; the official Start integration is `@tanstack/react-router-ssr-query`
  1.167.3 (`setupRouterSsrQueryIntegration`, a `QueryClient` per router, peers `@tanstack/react-router >=1.170.33`)
  [docs] [measured]. Its value is a cache across routes, background refetch and mutation invalidation; a prerendered
  site whose loaders run at build time has none of those, and the one per-visitor call (the consent default) is a single
  client request [inference]. Plain `useQuery` does not run on the server under the integration, and it uses
  `queryClient.query` (the older `ensureQueryData`/`prefetchQuery` are deprecated) — relevant only if revisited [docs].
- **Virtual.** Stable v3. Nothing in the design renders long lists: the catalog is tens of components and the palette
  list is small [inference]. React 19 logs a `flushSync` warning unless `useFlushSync: false`, and SSR needs
  `initialRect` [docs].
- **Form.** Stable v1 with `@tanstack/react-form-start` 1.33.6 for server validation [docs] [measured]. The design has
  no form; the consent banner is buttons and switches. ui's `form` component is built on `react-hook-form`, so its demo
  must use that [source] [inference].
- **Store.** v0; mainly the internal state layer of other TanStack libraries [docs]. Appearance belongs to
  `@codefast/theme` and consent to `@codefast/tracking`; it arrives transitively with Table anyway [source] [measured].
- **Pacer.** Beta [docs]. Filtering a build-time search index is synchronous and small; React's `useDeferredValue`
  covers typing jank, and cmdk filters itself [inference].
- **DB.** `1.0.0-rc.1.7` on `latest`; a reactive client store for API data, which a prerendered docs site lacks [docs]
  [measured].
- **AI.** Stable v1 SDK for streaming chat and tool calls; no AI feature is in the design [docs].
- **Redact.** v0 alternative React runtime for Start; it renders synchronously and does not implement full Fizz
  prerender/resume [docs]. The stack fixes React 19.3, and the sites exist to show `@codefast/ui` running on the React
  its consumers use [inference].
- **Ranger.** Not in tanstack.com's library list; `react-ranger` 0.0.5 peers `react ^16.8 || ^17 || ^18`, so React 19 is
  outside its range; ui's `slider` covers range input [docs] [measured] [source].

## Feature map

| Design feature                       | Owner                                                                      |
| ------------------------------------ | -------------------------------------------------------------------------- |
| ⌘K palette, one site or all packages | ui `command` (cmdk) + Pagefind index (pipeline note); a `keydown` opens it |
| Site switcher                        | ui components; links between subdomains                                    |
| Light/dark appearance                | `@codefast/theme`                                                          |
| Consent banner                       | `@codefast/tracking`                                                       |
| Benchmark tables                     | ui `Table`, plain JSX                                                      |
| Benchmark charts                     | ui `Chart` (TanStack Charts once ui moves to it)                           |
| ui catalog filter and "no match"     | Search param + ui `empty`                                                  |
| Interactive demos                    | Plain React and the package under demonstration                            |
| Docs pages with TOC                  | Guarded MDX + build-time Shiki (MDX note)                                  |
| Keyboard shortcuts                   | ⌘K only, a `keydown` listener; Hotkeys once more are added                 |
| Development                          | Devtools + Router panel                                                    |

No library on tanstack.com provides full-text search [docs].

## Sources

- `https://tanstack.com/llms.txt` and `https://tanstack.com/api/data/libraries` — read 2026-12-08.
- Each library's `https://tanstack.com/<lib>/latest/llms.txt` for query, table, charts, form, db, store, ai, virtual,
  pacer, hotkeys, markdown, highlight, redact, devtools, ranger, router, start — read 2026-12-08.
- `.md` pages read 2026-12-08 under `https://tanstack.com/`:
  `start/latest/docs/framework/react/guide/tanstack-query.md`, `router/latest/docs/integrations/query.md`,
  `query/latest/docs/framework/react/overview.md`, `table/latest/docs/overview.md`,
  `table/latest/docs/framework/react/quick-start.md`, `table/latest/docs/framework/react/guide/react-compiler.md`,
  `charts/latest/docs/{overview,stability,compatibility,installation,comparison}.md`,
  `charts/latest/docs/guides/{ssr-and-hydration,bundle-size-and-performance}.md`,
  `charts/latest/docs/framework/react/quick-start.md` (docs follow `main`, latest release 1.5.0),
  `form/latest/docs/overview.md`, `form/latest/docs/framework/react/guides/ssr.md`, `db/latest/docs/overview.md`,
  `store/latest/docs/overview.md`, `store/latest/docs/framework/react/quick-start.md`, `pacer/latest/docs/overview.md`,
  `hotkeys/latest/docs/overview.md`, `hotkeys/latest/docs/framework/react/{quick-start,guides/ssr}.md`,
  `markdown/latest/docs/{overview,guides/docs-preset,guides/syntax-highlighting,project/version-one,core-concepts/syntax-profile}.md`,
  `highlight/latest/docs/{overview,comparison,guides/ssr-and-client,guides/performance}.md`,
  `redact/latest/docs/{overview,start,compatibility}.md`, `devtools/latest/docs/{overview,production,vite-plugin}.md`,
  `virtual/latest/docs/{introduction,framework/react/react-virtual,api/virtualizer}.md`,
  `ai/latest/docs/getting-started/overview.md`, `ranger/latest/docs/overview.md`.
- npm registry via `npm view @tanstack/<pkg> version peerDependencies peerDependenciesMeta dependencies` — 2026-12-08;
  versions as in the verdict table, plus `react-query-devtools` 5.108.6, `react-form-devtools` 0.2.35,
  `react-pacer-devtools` 0.9.1, `devtools` 0.17.0, `devtools-vite` 0.8.7, `react-form-start` 1.33.6.
- Bundle measurement: esbuild 0.28.2, React 19.3.1, the package versions above and `recharts` 3.11.3, flags in
  [Scope and method](#scope-and-method).
- Repo at `8a1441ef5`: `pnpm-workspace.yaml` catalog, `apps/web/package.json`, `apps/web/vite.config.ts`,
  `apps/web/src/routes/__root.tsx`, `apps/web/src/features/package-docs/lib/markdown/render.impl.ts`,
  `apps/web/CLAUDE.md`, `packages/ui/package.json`, `packages/ui/DECISIONS.md`, `packages/theme/DECISIONS.md`,
  `packages/tracking/DECISIONS.md`, `benchmarks/*/results.json`; installed
  `node_modules/.pnpm/@tanstack+react-table@9.3.1…` and `@tanstack+react-devtools@0.10.15…`.

## Revisit when

- The sites add shortcuts beyond ⌘K, or Hotkeys leaves beta (a 1.0 release) — then reconsider Hotkeys, pinned exact.
- `@codefast/ui`'s `Chart` ships on TanStack Charts — then recheck SSR output and bytes on a benchmark page.
- A page needs client-refetched or per-visitor data beyond the consent default — reconsider Query with
  `@tanstack/react-router-ssr-query`.
- A demo highlights code in the browser (Highlight), or the docs content pipeline note changes its Markdown verdict.
- A feature renders hundreds of rows (Virtual) or adds a real form (Form).
- Devtools leaves alpha, or its Vite plugin stops stripping production imports by default.
