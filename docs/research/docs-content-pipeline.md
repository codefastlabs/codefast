# Docs content pipeline for the TanStack Start sites

Should the docs sites turn `packages/<pkg>/docs/` into React 19 pages on TanStack Start (Vite 8) with Content
Collections + TanStack Markdown, or another Markdown pipeline? The question covers component mapping, highlighting, TOC
and anchors, the search index, and the page served back as Markdown. The site reads `docs/` only; `README.md`,
`CHANGELOG.md`, `DECISIONS.md`, `ARCHITECTURE.md` and `spec/` stay on GitHub and are not rendered
([docs-authoring-format.md](docs-authoring-format.md#information-architecture-diátaxis)). No package has a `docs/` yet,
so the measurements below use those root files as a stand-in corpus.

**Status:** Don't adopt (reviewed 2026-12-08) — the sites use guarded MDX compiled with `@mdx-js/rollup`
([mdx-docs-on-tanstack-start.md](mdx-docs-on-tanstack-start.md)), not Content Collections + TanStack Markdown or any
other Markdown pipeline evaluated here. Four findings from this evaluation apply to the MDX pipeline: Shiki at build
time, `github-slugger` heading ids, Pagefind search, and twoslash waiting for TypeScript 7.1.

- The Markdown pipelines' advantage is GFM source that reads on GitHub, with components hidden in HTML comments or
  directives. `docs/` renders only on the sites, with shadcn-style JSX tags, so that advantage buys nothing [inference].
- What a route loader returns must be serializable, so compiled MDX is loaded as a module, not returned as loader data
  [docs][source].
- Highlight with Shiki 4 at build time, never during render, or Shiki ships to the browser; set heading ids with
  `github-slugger` so they match GitHub's [measured].
- Twoslash type hovers need a TypeScript 6 install beside TypeScript 7, so they wait for TypeScript 7.1's API
  [source][measured].
- Pagefind indexes the built HTML with no server, and `mergeIndex` searches across sites when each index is served with
  CORS for the hub's origin [docs].

## How TanStack Start shapes any pipeline

TanStack Start runs a route `loader` on the server during SSR and prerendering, and again in the browser on client
navigation. Prerendering crawls links by default and can also list paths under `pages`, and a file with a `server`
handler serves a non-HTML path such as `routes/llms[.]txt.ts` [docs]. So two things decide how any pipeline fits:

1. **What the loader returns has to be serializable.** Compiled MDX is JavaScript and can't be returned, so it is
   imported as a module. A parsed TanStack Markdown document, a Markdoc render tree and a hast tree are all plain JSON.
   Content Collections stores a collection's transform output only if it is serializable [docs][source][measured].
2. **Anything run at render time also ships to the client.** A highlighter passed to the renderer runs again on client
   navigation, which would put Shiki and its grammars in the browser bundle. Highlighting therefore belongs in the
   compile step, at build time, so the page carries highlighted markup and no highlighter [inference].

| Option                                      | Start / Vite 8 integration                                                                                                                                      | Components and allowlist                                                                                                                                                               | Frontmatter (Zod 4)                                                                  |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Content Collections + TanStack Markdown** | Documented in the Start guide and in Content Collections' TanStack Start quickstart; `@content-collections/vite` peers `vite ^6 \|\| ^7 \|\| ^8` [docs][source] | Comment components become `ComponentNode`s; the React renderer maps them through `components`, and a dispatcher that throws on unknown names enforces the allowlist [source][measured] | `schema: StandardSchemaV1` [source]                                                  |
| unified → `hast-util-to-jsx-runtime`        | No plugin of its own; runs inside a Content Collections `transform` [inference]                                                                                 | `remark-directive` (`:::name`) or raw-HTML tags mapped by `components`; the allowlist is a plugin you write [inference]                                                                | Whatever loader you pair it with                                                     |
| `@mdx-js/mdx` 3 / `@mdx-js/rollup`          | Rollup plugin with `enforce: "pre"` ahead of `@vitejs/plugin-react` [docs]                                                                                      | Any JSX or `import` in `.mdx` unless a remark guard rejects it (the MDX note's); a missing component is a runtime `_missingMdxReference` error [source]                                | None built in                                                                        |
| Markdoc 0.7                                 | Getting Started names only a Next.js integration guide; no Vite plugin [docs]                                                                                   | `{% tag %}` checked against a schema: `validate` reports `Undefined tag` — the strongest allowlist of all [measured]                                                                   | Frontmatter is a raw string; parse and validate it yourself [inference]              |
| Velite 0.4                                  | Separate CLI build step; its docs have a Next.js guide and no Vite one [source]                                                                                 | Through MDX [source]                                                                                                                                                                   | Its `s` schema bundles Zod 3-shaped types (`ZodTypeDef`, `_def`), not Zod 4 [source] |
| Fumadocs (`fumadocs-mdx` + `-core`) 16      | Official TanStack Start guide; `fumadocsMdx()` goes before `tanstackStart()`; pages load through `createServerFn` plus a client `preload()` [docs]              | MDX `components` from `useMDXComponents()`, spread over `fumadocs-ui` defaults [docs]                                                                                                  | Standard Schema [docs]; one string-literal `dir` per collection [docs]               |

## Build-time cost

Measured with `node bench.mjs` in a scratch install (not part of the repo; Node 26.14.0) over all 47
`packages/*/{README,DECISIONS,ARCHITECTURE,CHANGELOG}.md` and `packages/*/spec/*.md`, about 924 KB. The same warm Shiki
4.6.1 highlighter (6 languages, dual theme) served every row except MDX; each figure is one warm pass [measured]:

| Pipeline                                                                   | Time   | Files ok |
| -------------------------------------------------------------------------- | ------ | -------- |
| TanStack Markdown 1.2.1 + docs extensions + Shiki → `renderToStaticMarkup` | 170 ms | 47/47    |
| TanStack Markdown without a highlighter                                    | 69 ms  | 47/47    |
| Markdoc 0.7.0 parse + validate + transform + React render + Shiki          | 204 ms | 47/47    |
| unified 11 + remark-gfm + rehype-slug + `@shikijs/rehype` + `toJsxRuntime` | 731 ms | 47/47    |
| `@mdx-js/mdx` 3.1.1 `compile` only, no highlighting and no evaluation      | 655 ms | 47/47    |

All of these are small next to a site build [inference]. Gzipped client renderer size, measured with esbuild 0.25.12
`--bundle --minify` and React external: `renderMarkdownReact` 6965 B, `toJsxRuntime` 9812 B [measured].

## Components, islands and the allowlist

These describe the evaluated Markdown pipelines; the adopted tag model is the MDX note's.

- TanStack Markdown's `commentComponentsExtension` parses `<!-- ::name a="b" -->` and
  `<!-- ::start:name -->…<!-- ::end:name -->` into `ComponentNode { name, attributes, children }`. With no `tagName`,
  the React renderer emits `md-comment-component` with `data-component` and `data-attributes`, so
  `components["md-comment-component"]` is a single dispatcher, and a closed map that throws on an unknown name is the
  allowlist; `transformComponent` can rewrite nodes at parse time instead [source][measured].
- Static components render to HTML during prerendering. A demo the dispatcher maps to a client component hydrates with
  the route like any other React component. The page itself still hydrates, so "island" means a deferred client boundary
  inside a server-rendered page, not a zero-JS page; how to defer one is covered in
  [live-code-and-demos.md](live-code-and-demos.md) [inference].
- Container directives are not parsed: with `docsMarkdownExtensions()`, `:::note{kind="tip"}` and `::demo{id="a"}` come
  out as plain paragraph text, while GitHub alerts (`> [!NOTE]`) become `callout` nodes. Supporting `:::` syntax would
  take a custom `MarkdownExtension` `parseBlock` [measured][source].
- Raw HTML is escaped unless `allowHtml` is set, and unsafe URL protocols are removed by default [docs][source].
- Bare MDX runs any `import` or JSX expression, so its allowlist is a remark guard over the MDX tree, which the MDX note
  measured [source][measured].

## Highlighting and twoslash

- A Shiki highlighter created up front with `createHighlighter` highlights synchronously through `codeToHtml`, and
  `@shikijs/rehype` ran it inside a unified pipeline over the whole corpus [measured]. The same rehype step fits the
  `@mdx-js/rollup` compile [inference]. The Start guide uses `@tanstack/highlight` 1.2.12, which its README calls "not
  an editor parser or a TextMate engine", and it has no twoslash; Shiki gives parity with VS Code grammars and a path to
  type hovers [source].
- **Twoslash does not run on TypeScript 7.** `typescript@7.0.2` exports only `version` and `versionMajorMinor` from `.`,
  and its API sits under `./unstable/*`. `twoslash@0.3.9` peers `typescript ^5.5.0 || ^6.0.0` and
  `import ts from 'typescript'`, and against 7.0.2 it fails with
  `Cannot read properties of undefined (reading 'readFile')` [source][measured].
- The TypeScript 7.0 announcement says 7.0 "does not ship with an API", expects a new and different one in 7.1, and
  publishes `@typescript/typescript6` (6.0.2 on npm) for tools that still need the 6.0 API [docs]. The installed 7.0.2
  does export an unstable type-server API under `typescript/unstable/*`, which `packages/cli/src/core/type-server.ts`
  already uses, but it is not the 6.0 compiler API twoslash calls
  ([api-reference-generation.md](api-reference-generation.md)) [source].
- It works when TypeScript 6 is installed alongside: with `typescript@6.0.3` installed under an alias and passed as
  `createTwoslasher({ tsModule, tsLibDirectory })`, a `^?` query on a Zod type returned the expanded object type. Shiki
  rendered the popups through `createTransformerFactory(twoslasher, rendererRich())()` from `@shikijs/twoslash/core`.
  `transformerTwoslash({ tsModule })` alone failed, because it resolves `lib.*.d.ts` from the TypeScript 7 package
  directory, which has none [measured].
- Hovers would come from the TypeScript 6 checker reading `.d.ts` files TypeScript 7 emitted, so they can differ from
  what a TypeScript 7 consumer sees [inference].

## TOC and anchors

TanStack Markdown's default heading ids differ from GitHub's on 298 of 698 headings in the corpus (`@codefast/cli` →
`codefast-cli`, where GitHub gives `codefastcli`). With a per-document `github-slugger`, none differ, so the `#anchor`
links `pnpm cli:audit:links` checks resolve the same on GitHub and on the site [measured]. Whatever builds the TOC,
heading ids come from `github-slugger` [inference].

## Search index: Pagefind over Orama

- **Pagefind 1.6.0** indexes the built HTML after the build, has no server component, and loads index chunks on demand.
  `mergeIndex` searches another site's bundle in the browser, which covers ⌘K across sites; across subdomains each
  site's bundle must be served with CORS headers for the hub's origin. Its Node API (`createIndex`, `addHTMLFile`,
  `addCustomRecord`, `writeFiles`) can run as a step after Start's prerender [docs]. It indexes HTML, so it works the
  same whatever compiles the pages [inference].
- **Orama:** `@orama/orama` is at 3.1.18, published 2025-12-19 per `npm view @orama/orama time` [source]. The ZBSearch
  README calls itself "a zero-bs fork of Orama maintained by the original Orama team", and Fumadocs now imports
  `zbsearch`, not `@orama/orama` [docs][source]. A JSON index the client downloads in full, as with Fumadocs'
  `staticGET`, is the documented static mode, and its docs warn that it gets costly for large sites [docs].

## Markdown round-trip

MDX files carry JSX tags, Markdoc files carry `{% %}` tags, and `remark-directive`'s `:::` blocks show up literally, so
each needs a stringifier pass to produce readable Markdown for `llms.txt` (Fumadocs ships `remark-llms`)
[source][inference]. The MDX note measures an mdast serializer for that; the output is served from a Start server route
listed under prerender `pages` [docs].

## Why not the others

- **Fumadocs:** it has the strongest documented Start integration, but it is MDX-first. It brings its own `fumadocs-ui`
  (Base UI or Radix), which duplicates `@codefast/ui`. Its default search is a server route, and each collection takes a
  single string-literal `dir`, so every package would need its own collection [docs][inference]. `fumadocs-core`'s
  headless helpers (`toc`, `source/llms`) remain an option à la carte [source].
- **Content Collections + TanStack Markdown:** the fastest pipeline measured and documented by the Start guide, but its
  components live in HTML comments, a syntax chosen for GitHub readability, and its quickstart imports the collection
  through a tsconfig `paths` alias, which the root `CLAUDE.md` Imports rule replaces with `#` [docs][measured][source].
- **Plain unified:** the most flexible, but slower on these files, and the allowlist and anchors would be ours to write
  [measured][inference].
- **Markdoc:** best-in-class validation, but no Vite or Start integration, and the `{% %}` syntax shows up on GitHub and
  npm [docs][measured].
- **Velite:** Zod 3 schema, and a separate CLI with no Vite plugin [source].

## Open questions for the owner

- Where each site's Pagefind bundle is served and which CORS headers it sends, so the hub's `mergeIndex` can read it;
  the [docs sites proposal](../proposals/docs-sites-architecture.md) settles this with the first two sites.

## Sources

- `https://tanstack.com/start/latest/docs/framework/react/guide/rendering-markdown`, read 2026-12-08 with
  `@tanstack/react-start` 1.170.1 latest (catalog `^1.170.0`).
- `https://tanstack.com/start/latest/docs/framework/react/guide/static-prerendering` and `…/guide/server-routes`, read
  2026-12-08.
- `https://tanstack.com/markdown/latest/docs/core-concepts/rendering`, read 2026-12-08; `@tanstack/markdown` 1.2.1
  (`dist/react.{js,d.ts}`, `dist/types.d.ts`, `dist/extensions/{docs,comment-components}.*`), repo `TanStack/markdown`
  at `344e68e8`.
- `@tanstack/highlight` 1.2.12, README and `dist/markdown.d.ts`.
- `@content-collections/core` 0.15.5 (`dist/index.d.ts`), `@content-collections/vite` 0.3.2,
  `@content-collections/markdown` 0.1.4; `docs/quickstart/tanstack-start.mdx` and `docs/serialization.mdx` from
  `sdorra/content-collections` at `de546fad`.
- unified 11.0.5, remark-parse 11.0.0, remark-gfm 4.0.1, remark-rehype 11.1.2, rehype-slug 6.0.0,
  `hast-util-to-jsx-runtime` 2.3.7, github-slugger 2.0.0.
- `@mdx-js/mdx` 3.1.1 (`lib/compile.d.ts`, `lib/plugin/recma-jsx-rewrite.js`), `@mdx-js/rollup` 3.1.1;
  `https://mdxjs.com/docs/getting-started/`, read 2026-12-08.
- `@markdoc/markdoc` 0.7.0; `https://markdoc.dev/docs/getting-started`, read 2026-12-08.
- `velite` 0.4.0 (`dist/index.d.ts`, `package.json`); `zce/velite` `docs/guide` listing.
- `fumadocs-core` 16.20.0 and `fumadocs-mdx` 16.0.0 (`package.json` exports, `dist/search/server.js`,
  `dist/build-default-*.js`); `https://www.fumadocs.dev/docs/manual-installation/tanstack-start`, `…/docs/mdx/vite`,
  `…/docs/mdx/collections` and `…/docs/headless/search/orama`, read 2026-12-08.
- shiki, `@shikijs/rehype` and `@shikijs/twoslash` 4.6.1 (catalog `shiki ^4.6.0`);
  `https://shiki.style/packages/twoslash`, read 2026-12-08; `twoslash` 0.3.9 (`dist/index.mjs`, `dist/core.mjs`),
  `@typescript/vfs` as installed with it.
- `typescript` 7.0.2 (catalog `^7.0.2`, `node_modules/.pnpm/typescript@7.0.2/.../package.json`), `typescript` 6.0.3,
  `@typescript/typescript6` 6.0.2 on npm; `https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/`, read
  2026-12-08.
- `pagefind` 1.6.0; `https://pagefind.app/docs/`, `…/docs/multisite/` and `…/docs/node-api/`, read 2026-12-08.
- `@orama/orama` 3.1.18 (npm `time`); `https://github.com/oramasearch/orama` and
  `https://github.com/micheleriva/zbsearch` (`zbsearch` 4.0.4), read 2026-12-08.
- Catalog pins read from `pnpm-workspace.yaml`: react `^19.3.1` (npm 19.3.1), vite `^8.4.0` (npm 8.4.1), zod `^4.6.7`
  (npm 4.6.7).

## Revisit when

- TypeScript 7.1 ships its new API, or twoslash or `@shikijs/twoslash` declares TypeScript 7 support, which would drop
  the TypeScript 6 sidecar.
- The MDX note's verdict changes, or `@tanstack/markdown` or the Start "Rendering Markdown" guide gains a declared-tag
  model that serves the same pages.
- Pagefind changes `mergeIndex` or its Node API, or the ZBSearch/Orama split settles on one maintained package.
