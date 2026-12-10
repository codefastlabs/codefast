# Building the docs sites on TanStack Start and TanStack Router

How should the rebuilt docs sites — the `codefastlabs.com` hub plus one subdomain per published package — be built on
TanStack Start + TanStack Router (decided by the owner), hosted on Vercel, and deployed per package release from that
release's git tag?

**Status:** Adopt (reviewed 2026-12-10) — one thin Start app per site over a shared `internal/` shell package, every
page statically prerendered with the Nitro `vercel` preset, each page loaded as its own chunk that the route loader
resolves, and each site deployed by the release workflow from its package's stable tag.

- Prerendering is the right mode for every page type in the design: the content changes only when a package releases,
  and a release triggers a rebuild, so ISR, SPA mode and selective SSR have nothing to add [inference]. A minimal app on
  the current versions prerendered pages, a server route (`/llms.txt`) and `sitemap.xml` into `.vercel/output/static`
  [measured].
- One app per site, not one app routing every subdomain: Router's `rewrite` option does document subdomain routing
  [docs], but prerendering requests every page from a localhost preview server and `sitemap.host` takes one host
  [source], and one deployment would move every site at once, which breaks "docs match the version badge" [inference].
- Content loads per page: importing a whole Content Collections collection in a route loader put every document into the
  client entry chunk [measured], so each page is its own MDX chunk behind a non-eager `import.meta.glob` that the loader
  resolves, and client navigation fetches that static chunk with no server call
  ([mdx-docs-on-tanstack-start.md](mdx-docs-on-tanstack-start.md)) [measured].
- Five open upstream bugs shape the config: duplicate `<link rel="canonical">` from parent and child `head()`, `#hash`
  and `?query` links crawled as pages and listed in the sitemap, `?query` pages written over the plain page's file,
  `retryCount` that drops a failed page instead of retrying it, and misses on Vercel always invoking the server function
  [measured] [source] [docs: issues]. Each has a workaround below. A failed page also never fails the build through
  Start itself: it surfaces only as an unhandled rejection, so the build confirms every page through
  `prerender.onSuccess` [source] [measured].

## Versions verified

| Package                  | Catalog pin     | Installed in repo | Latest on npm |
| ------------------------ | --------------- | ----------------- | ------------- |
| `@tanstack/react-start`  | `^1.170.1`      | 1.170.1           | 1.170.1       |
| `@tanstack/react-router` | `^1.171.0`      | 1.171.0           | 1.171.0       |
| `nitro`                  | `3.0.261103-rc` | 3.0.261103-rc     | 3.0.261103-rc |
| `vite`                   | `^8.4.0`        | 8.4.1             | 8.4.1         |
| `typescript`             | `^7.0.2`        | 7.0.2             | 7.0.2         |
| `react`                  | `^19.3.1`       | 19.3.1            | 19.3.1        |
| `zod`                    | `^4.6.7`        | —                 | 4.6.7         |

`apps/di/node_modules/@tanstack/react-start` resolves to 1.170.1, which links `@tanstack/start-plugin-core` 1.173.1
[measured: `readlink -f`]. The prerender, queue and post-build claims below were read from that installed copy; the
Router claims from a scratch install of `@tanstack/router-core` 1.172.0 and `@tanstack/router-plugin` 1.170.1
[measured]. Start 1.170.1 peers `vite >=8.0.0`, `react >=18 || >=19` and declares `engines.node >=22.12.0` [source].

## Rendering mode per page type

TanStack Start offers four modes [docs]:

- **Static prerendering** —
  `tanstackStart({ prerender: { enabled, crawlLinks, filter, concurrency, failOnError, autoStaticPathsDiscovery, retryCount, retryDelay, maxRedirects, onSuccess, headers }, pages: [{ path, prerender, sitemap }] })`.
  Static routes are discovered automatically; `$param` routes, pathless `_layout` routes and routes without a component
  (server routes) are not, so they must be linked from a crawled page or listed in `pages` [docs] [source]. Prerendering
  turns itself on when any `pages` entry enables it, unless `prerender.enabled` is set [source: `post-build.js`]. Start
  writes its own `sitemap.xml` only when the config has a `sitemap` key, whose `enabled` then defaults to `true`
  [source: `post-build.js`, `schema.js`].
- **ISR** — Start has no ISR mechanism of its own: it is `Cache-Control` (`s-maxage`, `stale-while-revalidate`) set from
  a route's `headers()` on a server-rendered response, honoured by the CDN [docs]. Nitro's Vercel docs warn that a
  prerendered file is served before the ISR function runs, so `isr` and `prerender` on the same route never combine
  [docs: Nitro]. The ISR guide's `prerender.routes` option does not exist in the schema (zod strips it silently)
  [source] [docs: issue #7580].
- **SPA mode** — `spa: { enabled, maskPath, prerender }` prerenders only the root route into `/_shell.html` and serves
  it for every miss [docs] [source]. Less crawlable; nothing in the design needs it.
- **Selective SSR** — per-route `ssr: true | false | 'data-only'` or a function, with `defaultSsr` on `createStart`;
  children can only become more restrictive [docs].

Deferred hydration is the tool for interactive demos, not selective SSR:
`<Hydrate when={visible() | idle() | interaction() | media() | condition() | never() | load()}>` from
`@tanstack/react-start` and `@tanstack/react-start/hydration` keeps the server HTML and splits the subtree into its own
chunk by default (`split`), inside the one React tree, so context still flows [docs] [source: exported from 1.170.1 and
from the installed 1.170.0]. It is marked **experimental** [docs].

| Page type                                                         | Mode                                                                                                          |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Docs page, section index, migration, CLI command, building blocks | Prerender                                                                                                     |
| Benchmarks                                                        | Prerender; data read at build time (charts: [tanstack-ecosystem-for-docs.md](tanstack-ecosystem-for-docs.md)) |
| Component catalog                                                 | Prerender the unfiltered page; filters and tabs are search params resolved on the client                      |
| Component detail / example page                                   | Prerender; heavy demos inside `<Hydrate when={visible()}>` ([live-code-and-demos.md](live-code-and-demos.md)) |
| 404                                                               | Root `notFoundComponent`; see the Vercel miss behaviour under [Hosting](#hosting-on-vercel)                   |
| `llms.txt`, `*.md` endpoints, search index                        | Server routes listed in `pages` so they prerender to static files                                             |

## Hosting on Vercel

- Start's hosting guide says, for Vercel, only "Follow the Nitro deployment instructions": add `nitro()` from
  `nitro/vite` after `tanstackStart()` [docs]. Vercel's own TanStack Start page documents the same Nitro plugin and
  Fluid compute functions [docs: Vercel]. There is no separate Vercel adapter.
- Nitro selects the `vercel` preset on Vercel builds (or `NITRO_PRESET=vercel`) and writes the Build Output API layout:
  `.vercel/output/static/` for assets and prerendered files, `.vercel/output/functions/__server.func` for the server,
  and `config.json` routes [source] [measured]. Its `deploy` command is `npx vercel deploy --prebuilt` [source].
- **No edge runtime:** Nitro 3's presets are `vercel` (Node or Bun function, `web` or `node` entry format),
  `vercel-static` and `vercel-dev`; there is no `vercel-edge` [source]. The function's Node version follows
  `engines.node`, else the build's Node, clamped to 22/24/26 [docs: Nitro] — a build on Node 26.14 chose `nodejs26.x`
  [measured].
- **`vercel` preset, recommended.** Prerendered pages are served from the CDN by the `filesystem` handle; everything
  else falls through to `/__server` [measured: `config.json`]. Page content needs no function at runtime (see
  [Content loading](#content-loading)); the function serves server routes and misses. Cost: every unknown path runs the
  function to render the 404 — the open Nitro issue #5195 asks for a static 404 instead [docs: issue].
- **`vercel-static`, only with care.** It produced a function-free output, but Nitro then prerenders with its own
  crawler and Start's prerenderer re-crawls the static result: `/llms.txt` failed unless Nitro's `prerender.routes` also
  listed `/` and `crawlLinks` [measured]. Without a function, server functions and unprerendered server routes do not
  exist at runtime [inference].
- **Env vars:** server code reads unprefixed `process.env` inside handlers, never at module scope; client code sees only
  `VITE_`-prefixed values, inlined at build [docs]. A prerendered site bakes every value in at build time [inference].
- **Domains:** one Vercel project per site, each with its own domain; Hobby allows 25 projects per Git repository and 50
  domains per project [docs: Vercel limits].

## One app per site, sharing a shell package

| Criterion     | One app, host-based routing                                                                                                                                                           | One app per site + shared shell                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Routing       | `createRouter({ rewrite: { input, output } })` maps `ui.example.com/x` → `/ui/x`; cross-origin output renders a hard `<a>` [docs]                                                     | Plain routes per app                                             |
| Prerender     | Pages are fetched from a localhost preview server [source: `vite/prerender.js`], so `input` cannot see the host; you would prerender `/ui/*` and add Vercel host rewrites [inference] | Works as designed                                                |
| Sitemap       | `sitemap.host` is one string [source: `build-sitemap.js`]                                                                                                                             | One host per app                                                 |
| Deploy timing | One deployment ships every site at the same commit [inference]                                                                                                                        | Each site deploys on its own release                             |
| Typed routes  | One route tree holding every site's routes [inference]                                                                                                                                | One tree per site                                                |
| Duplication   | None                                                                                                                                                                                  | Thin: `vite.config.ts`, `src/router.tsx`, `src/routes/*` per app |

Recommendation: `apps/<site>` per site (hub, ui, di, tv, di-testing, theme, tracking, cli, typescript-config), each a
thin Start app; layout, header/site switcher, footer, docs nav, ⌘K, consent banner, the components for the MDX tag
vocabulary and a `vite.config` factory live in an `internal/` workspace package, and the MDX compiler setup in another
[inference]. Keep **route files inside each app**: Start's import protection checks only files inside the app's
`srcDirectory` by default [docs], and open issue #8514 reports that symlinked route files (what pnpm makes of a
workspace package) skip the client-side `server.handlers` strip [docs: issue]. A shared package exports components and
functions; each app's routes call them.

## Deploy on release, from the release tag

1. **Turn off Git auto-deploys for production.** Vercel's GitHub Actions guide sets `git.deploymentEnabled: false` so
   Actions owns deployment; the option also takes a branch map (`{ "main": false }`) to keep PR previews [docs: Vercel].
   Vercel's built-in "skip unaffected projects" only decides which projects build on a push [docs: Vercel monorepos], so
   it cannot express "deploy when this package publishes".
2. **Trigger from the release job.** `changesets/action@v2.1.2` (the version `release.yml` pins) outputs `published` and
   `published-packages` — a JSON array of `{ name, version }` — after `changeset publish` [docs: action.yml]. Note the
   v2 output name is kebab-case.
3. **Skip prereleases.** The repo's tags are `@codefast/<pkg>@<version>` and include canary tags from the `canary`
   branch [measured: `git tag`]; deploy only versions without a `-` suffix.
4. **Build and deploy prebuilt, per site:** a matrix over the published packages runs
   `vercel pull --yes --environment=production`, `vercel build --prod`, `vercel deploy --prebuilt --prod` with that
   site's `VERCEL_PROJECT_ID`, `VERCEL_ORG_ID` and `VERCEL_TOKEN` [docs: Vercel KB]. Run the build with the app as the
   working directory: open issue #8825 reports that prerender resolves paths against `process.cwd()`, not Vite's `root`
   [docs: issue].
5. **Versioned content.** At publish time the tag points at the commit the job checked out, so shell and content agree
   [inference]. To redeploy a site after a shell change without a release, build the shell from `main` and the content
   from the package's newest stable tag (`git tag --list '@codefast/ui@*' --sort=-v:refname`, first entry without `-`),
   extracted with `git archive <tag> packages/<pkg>/docs` over the checkout's `packages/<pkg>/docs/`, which the page
   glob reads [inference].

## Router features the design needs

All confirmed against `@tanstack/router-core` 1.172.0 / `@tanstack/react-router` 1.171.0 exports [source].

- **Layouts and groups:** a pathless `_layout.tsx` wraps children with a component; a `(group)` folder is purely
  organisational and adds no layout [docs]. `[.]` escapes a dot (`llms[.]txt.ts`); `{$slug}.md` gives a param with a
  suffix for `.md` endpoints [docs].
- **Typed search params with Zod 4:** pass the schema straight to `validateSearch`; `@tanstack/zod-adapter` 1.167.0
  peers `zod ^3` only [docs] [source]. `.catch()` alone keeps the param **required** on `<Link>`; `.default(x).catch(x)`
  makes it optional and tolerant of bad input [measured: `tsc` 7.0.2].
- **Head:** `head()` returns `meta`, `links`, `styles`, `scripts`, rendered by `<HeadContent />` and `<Scripts />`;
  `title` and `meta` dedupe (last wins), `links` do not — see [Known issues](#known-issues-that-shape-the-config) [docs]
  [measured]. OG images are `meta` entries pointing at static files.
- **Not found and errors:** `notFound()` + `notFoundComponent` / `defaultNotFoundComponent`,
  `notFoundMode: 'fuzzy' | 'root'`; `errorComponent` / `defaultErrorComponent` [docs] [source].
- **Preloading:** `defaultPreload: 'intent'`, `defaultPreloadDelay`, `defaultPreloadStaleTime` [docs] [source].
- **Scroll and anchors:** `scrollRestoration: true`, `scrollRestorationBehavior`, `getScrollRestorationKey`;
  `hashScrollIntoView` on navigation and `resetScroll` [docs] [source]. Write TOC links as `href="#id"`: the crawler
  follows only hrefs starting with `/` or `./` [source], so `/page#id` becomes a crawl target.
- **Server routes:** `createFileRoute(path)({ server: { handlers: { GET } } })` for `llms.txt`, `.md` and the search
  index; list them in `pages` [docs] [measured].
- **Server functions and middleware:** `createServerFn({ method: 'GET' }).validator(...).handler(...)` (the method is
  `validator` in 1.170.1) [source]; `createMiddleware().server(...)`; CSRF middleware is automatic unless the app
  defines `src/start.ts`, which must then add `createCsrfMiddleware()` itself [docs].
- **Import protection:** on by default; `*.server.*` and `@tanstack/react-start/server` are denied in the client
  (`error` in build, `mock` in dev), `*.client.*` in the server; `@tanstack/react-start/server-only` and `client-only`
  marker imports; scope is the app's `srcDirectory` unless `importProtection.include` widens it [docs] [source].
- **TypeScript 7:** a scratch app with file routes, typed params, `Hydrate` and Zod 4 search params type-checked with
  `tsc` 7.0.2, and a wrong `params` key failed with TS2353 [measured]. Neither Start nor Router imports TypeScript's JS
  API [measured: grep of `dist/`].

## Content loading

The page format and compiler are in [mdx-docs-on-tanstack-start.md](mdx-docs-on-tanstack-start.md): each
`packages/<pkg>/docs/**/*.mdx` page compiles with `@mdx-js/rollup` into its own chunk, listed by a non-eager
`import.meta.glob`, and the route `loader` resolves the page module so prerendered HTML has no pending Suspense
boundary.

- **Load per page, never per collection.** Loaders run on the server during prerender and in the browser on client
  navigation [docs]. Importing a whole Content Collections collection in a route loader put the document text into the
  client entry chunk [measured: grep of `.vercel/output/static/assets`]. A non-eager glob of MDX modules left the entry
  and route chunks free of page content, and each page chunk loaded only on its page [measured].
- **No server call on client navigation.** The loader imports the page chunk as a static asset, so client navigation
  needs no `/_serverFn/*` request [measured]. The alternatives that keep prose out of JS (hast as loader data, Start
  RSC) need a function on every navigation; that comparison is in the MDX note [measured].
- **Content outside the app root.** The glob reads `packages/<pkg>/docs/` from the app; compiled MDX imports only
  `react/jsx-runtime`, which resolved without `resolve.dedupe` [measured].
- `import.meta.glob` with `query: '?raw'` splits each match into its own lazy chunk [docs: Vite 8.4.1]; it suits demo
  source files shown on a page [inference].

## Known issues that shape the config

| Issue                                                                                                                                                      | Evidence                                                 | Workaround                                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Child `head().links` cannot override the parent's; two canonicals ship (#6719)                                                                             | [measured] both `<link rel="canonical">` in the HTML     | Set `canonical` only in leaf routes, never in `__root`                                                                                                   |
| `/#x` and `?q=` links become crawl targets and sitemap entries; `filter` does not remove them from the sitemap (#8516)                                     | [measured] [source: pages pushed before `filter`]        | `filter: ({ path }) => !/[?#]/.test(path)`, or list pages with `crawlLinks: false`; omit the `sitemap` key and generate `sitemap.xml` from the page list |
| A `?query` page is written to the same file as the plain page (`split(/[?#]/)`)                                                                            | [source: `prerender.js`] [measured: both fetched]        | Never page or prerender by search param; any paged list takes a path param                                                                               |
| `retryCount` never retries: the retry re-adds the page through the `seen` check, which drops it, so the failure is swallowed and the build exits 0 (#8120) | [source: `prerender.js`] [measured: probe] [docs: issue] | Leave `retryCount` at its default 0 and `failOnError` on; see [A failed page and the exit code](#a-failed-page-and-the-exit-code)                        |
| Misses invoke `/__server` on Vercel (Nitro #5195)                                                                                                          | [measured: `config.json`] [docs: issue]                  | Accept, or `vercel-static` with the trade-offs above                                                                                                     |
| `<Hydrate>` loses server HTML when a context above it changes before the gate opens (#8778)                                                                | [docs: issue]                                            | Test with the appearance provider, whose `useSyncExternalStore` value can change after hydration [source: `packages/theme`]                              |
| `prerender` resolves against `process.cwd()` (#8825)                                                                                                       | [docs: issue]                                            | Build from the app directory                                                                                                                             |
| pnpm symlinked layout: `createServerFn is not a function` in one Drizzle-shaped graph (#8139)                                                              | [docs: issue]                                            | Smoke-test the built function in CI                                                                                                                      |
| Vite 8.4 `server.fs.allow: []` empties dev route CSS (#9000)                                                                                               | [docs: issue]                                            | Keep the default `allow` list                                                                                                                            |
| TS7 needs `Register` augmented in both `router-core` and `react-router` for server request context (#8186)                                                 | [docs: issue]                                            | Only if a typed request context is used                                                                                                                  |
| Nitro `vercel` preset + prerender crash (#6562)                                                                                                            | [measured: does not reproduce on nitro 3.0.261103-rc]    | None needed                                                                                                                                              |

### A failed page and the exit code

- **Retries swallow the error.** With `retryCount > 0`, a failed page logs `Encountered error, retrying`, waits
  `retryDelay`, then calls `addCrawlPageTask(page)`, which returns at once because the path is already in `seen`; the
  task does not throw, so the page is never requested again and never written [source: `prerender.js`]. A probe calling
  the installed `prerender()` with a stub handler and `retryCount: 2` requested each failing path once, wrote only `/`,
  and exited 0 [measured]. `failOnError: false` drops a failed page the same way [source].
- **Without retries, the error escapes Start.** The task throws inside the promise `queue.add` returns, which
  `prerenderPages` never awaits; `queue.start()` resolves when the queue settles and never rejects, so `prerender()`
  resolves and its `try`/`catch` never sees the error [source: `prerender.js`, `queue.js`]. The error reaches Node only
  as an unhandled rejection. Under Node's default, that kills the process: the same probe exited 1 [measured], as did
  `npx vite build` in `apps/di` (vercel preset) with a nonexistent `/__probe-missing` added to `pages`
  (`Error: Failed to fetch /__probe-missing`) [measured]. With any `unhandledRejection` listener installed, the probe
  logged both failures and exited 0 [measured].
- **A Nitro preset can install that listener.** Start prerenders against `vite.preview`, and Nitro's preview plugin
  loads the built server entry in the build process (`startPreview` → srvx `loadServerEntry` → `import()`); the
  `node-server`, `node-cluster`, `bun` and `deno` entries call `trapUnhandledErrors()` at module scope, which logs
  `[unhandledRejection]` instead of crashing, and the `vercel` entry does not [source]. So under those presets a failed
  page would log and the build exit 0 [inference: not built end to end].
- **Mitigation.** Leave `retryCount` at 0 and `failOnError` on, record each page `prerender.onSuccess({ page, html })`
  reports (it is called after the file is written), and fail a later `buildApp` plugin (`order: "post"`,
  `enforce: "post"`, after Start's post-build plugin) when a listed page did not report [source: `schema.js`,
  `vite/plugins.js`]. The repo does this:
  [The site build finishes inside Vite](../../internal/docs-shell/DECISIONS.md#the-site-build-finishes-inside-vite).

## Open questions for the owner

- **Never page by search param:** prerender cannot write `?page=2` as its own file, so any paged list takes a path
  param. The sites render no changelog: `CHANGELOG.md` stays on GitHub.
- **`vercel` vs `vercel-static`:** page chunks need no function, so the choice turns on server routes and the 404:
  `vercel` renders misses in the function, `vercel-static` drops function cost but needs every server route prerendered.
- **Shell from `main` vs from the tag** when redeploying a site without a release.
- **Hub cross-package search** uses Pagefind's `mergeIndex` ([docs-content-pipeline.md](docs-content-pipeline.md)),
  which needs each site's index at a known URL served with CORS for the hub; where that URL is stays open.

## Sources

- TanStack Start docs (Markdown via `https://tanstack.com/start/latest/llms.txt`, fetched 2026-12-08; repo
  `TanStack/router` main at `b8fbe034`): under `https://tanstack.com/start/latest/docs/framework/react/guide/`, the
  pages `static-prerendering`, `isr`, `spa-mode`, `selective-ssr`, `deferred-hydration`, `hosting`, `import-protection`,
  `seo`, `geo`, `rendering-markdown`, `server-functions`, `static-server-functions`, `middleware`,
  `environment-variables`, `server-routes`, `cdn-asset-urls` and `production-checklist` (each `.md`).
- TanStack Router docs (via `https://tanstack.com/router/latest/llms.txt`, same date):
  `routing/file-naming-conventions.md`, `routing/routing-concepts.md`, and under `guide/` the pages `search-params`,
  `path-params`, `url-rewrites`, `document-head-management`, `not-found-errors`, `preloading`, `scroll-restoration` and
  `navigation` (each `.md`).
- TanStack Markdown docs: `https://tanstack.com/markdown/latest/docs/core-concepts/syntax-profile.md`,
  `guides/docs-preset.md` (`@tanstack/markdown` 1.2.1).
- Source read from the repo's install (2026-12-10): `@tanstack/start-plugin-core` 1.173.1 under
  `node_modules/.pnpm/@tanstack+start-plugin-core@1.173.1_…/`, `dist/esm/` files `schema.js`, `prerender.js`,
  `queue.js`, `post-build.js`, `vite/plugins.js`, `vite/post-server-build.js` and `vite/prerender.js`; `nitro`
  3.0.261103-rc (`dist/vite.mjs`, `dist/_chunks/nitro3.mjs`, `dist/runtime/internal/error/hooks.mjs`,
  `dist/presets/node/runtime/node-server.mjs`, `dist/presets/vercel/runtime/vercel.node.mjs`) and its `srvx` 1.0.8
  (`dist/loader.mjs`).
- Source read from a scratch npm install (2026-12-08): `build-sitemap.js` from `@tanstack/start-plugin-core` 1.173.1,
  `@tanstack/react-start` 1.170.1 (`package.json`, `dist/esm/index.d.ts`), `@tanstack/router-core` 1.172.0
  (`router.d.ts`, `rewrite.d.ts`), `@tanstack/start-client-core` (`createServerFn.d.ts`), `nitro` 3.0.261103-rc
  (`dist/_presets.mjs`), `@content-collections/core` 0.15.5 and `@content-collections/vite` 0.3.2, `fumadocs-core`
  16.20.0, `typescript` 7.0.2.
- Nitro Vercel provider: `https://nitro.build/deploy/providers/vercel` (nitrojs/nitro main at `a8929855`).
- Vercel: `https://vercel.com/docs/frameworks/full-stack/tanstack-start` (page `last_updated` 2026-11-14),
  `https://vercel.com/docs/monorepos`, `https://vercel.com/docs/project-configuration/git-configuration`,
  `https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel`, `https://vercel.com/docs/limits`.
- `changesets/action` v2.1.2 `README.md` and `action.yml`.
- Content Collections TanStack Start quickstart: `docs/quickstart/tanstack-start.mdx` in `sdorra/content-collections` at
  `de546fad` (the site returned a bot checkpoint). Fumadocs:
  `https://fumadocs.dev/docs/tanstack-start/manual-installation`, `/docs/mdx/vite`, `/docs/headless/search/orama`. Vite:
  `https://vite.dev/guide/features#glob-import` (8.4.1).
- Issues (open, read 2026-12-08): TanStack/router #6562, #6719, #6787, #7580, #7630, #8031, #8139, #8186, #8514, #8516,
  #8778, #8825, #9000; nitrojs/nitro #5195. TanStack/router #8120 still open by `gh issue view` (read 2026-12-10).
- Repo: `pnpm-workspace.yaml` catalog, `pnpm-lock.yaml`, `.changeset/config.json`, `.github/workflows/release.yml`,
  `git tag`, `packages/theme/src/appearance-provider.tsx`, all at `8a1441ef5`.
- Measured in a scratch directory outside the repo, Node 26.14.0: a minimal Start app (`__root`, index with `<Hydrate>`,
  `docs.$slug`, `catalog` with Zod search, `llms[.]txt` server route) built with `NITRO_PRESET=vercel npx vite build`
  and `NITRO_PRESET=vercel-static npx vite build`, inspected with `find`, `grep` and `cat .vercel/output/config.json`;
  type-checked with `npx tsc -p .` (7.0.2). Not run: a real Vercel deployment, client-side navigation in a browser,
  `staticFunctionMiddleware`, or a `<Hydrate>` boundary under `@codefast/theme`.
- Measured 2026-12-10, Node 26.14.0: a scratch script importing the installed `prerender.js` with a stub handler (`/`
  ok, `/flaky` failing once, `/missing` always failing; `crawlLinks: false`), run as `node probe.mjs` with `retryCount`
  0 and 2 and with an `unhandledRejection` listener, exit codes from `$?`. The `apps/di` build with `/__probe-missing`
  was run by the requesting session, not re-run here. Not run: a build under Nitro's `node-server` preset.

## Revisit when

- Deferred hydration or server components leave experimental, or #8778 is fixed.
- Start fixes #6719, #8516 or #8120 (drop the matching workaround), or adds per-host prerender or sitemap.
- Nitro ships a static 404 for misses (#5195) or a `vercel-edge` preset.
- Vercel ships first-class TanStack Start ISR, or its monorepo skipping learns release triggers.
