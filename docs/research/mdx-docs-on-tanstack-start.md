# shadcn-style MDX docs on TanStack Start

How do the rebuilt sites get shadcn-style docs pages on TanStack Start (Vite 8, React 19.3, TypeScript 7)? That means
thin MDX in `packages/<pkg>/docs/`, a declared set of JSX tags whose components the site app defines, and shown code
read from real `.ts`/`.tsx` files. The owner has settled MDX as the format, one prerendered Start app per site, and that
the sites render only `docs/`.

**Status:** Adopt (reviewed 2026-12-08) — compile each page with `@mdx-js/rollup` 3.1.1 into its own lazy chunk. A
remark guard fails the build on anything outside one Zod-declared tag vocabulary. Don't adopt `fumadocs-mdx`. Wait on
Start's React Server Components. If shipping prose as JavaScript becomes a problem, fall back to compiling MDX into a
hast tree that a server function returns.

- Measured on a prerendered Start 1.170.1 app: with a plain MDX module per page, a 57 KB prose page ships a 60.7 KB JS
  chunk (9.0 KB gzipped). No other page loads that chunk, and client navigation fetches it as a static asset with no
  server function. The hast-as-data and RSC lanes ship no per-page JS. They put the prose in the HTML a second time
  instead (126–132 KB of HTML against 60 KB), so after gzip all three cost about 20 KB per page [measured].
- The data and RSC lanes need a server function on every client navigation (94.7 KB JSON or 62.2 KB Flight). RSC also
  adds 25 KB (7.9 KB gzipped) to the entry chunk and is "experimental … into early v1" [measured][docs].
- On Start, `fumadocs-mdx` 16 renders MDX in a client component as its docs say. The prose page's chunk was 179 KB (two
  to three times the source: body JSX, search data and LLM Markdown). The route chunk carried Zod and the loader (207
  KB). Content outside the app root also needed `resolve.dedupe` to build [measured][docs].
- "Markdown + declared tags" is enforceable: a 50-line remark plugin over `mdxjsEsm`, `mdx*Expression` and `mdxJsx*`
  nodes, with one `z.strictObject` per tag, failed `vite build` with file, line and column on every case tried. `tsc` 7
  enforces the site's component map against the same vocabulary [measured].
- `oxfmt` formats `.mdx`, but it rewrote `<Step>text</Step>` into block form and changed the MDX tree. `oxlint` lints
  nothing in `.mdx`, and MDX editor tooling still needs TypeScript 6 [measured][docs].

## Lanes measured

A scratch monorepo (outside the repo) had `packages/pkg/docs/{select,long-prose}.mdx`. `select.mdx` holds
`<ComponentPreview name="select-demo" />`, prose and `<ComponentSource name="select-demo" />`. `long-prose.mdx` is
57,438 B of prose under 20 headings (8,657 B gzipped). Each lane is a Start app built with `npx vite build` (Nitro
`node-server`, and `NITRO_PRESET=vercel` for lanes A/C, whose asset sizes matched). Every page was prerendered with
`crawlLinks`. Client JS comes from `playwright-core` 1.65.2 driving Chrome. The script counts script response bodies on
a cold load and after a `<Link>` click. Sizes are raw / `gzip -9` [measured].

Versions: `@tanstack/react-start` 1.170.1, `@tanstack/react-router` 1.171.0, Vite 8.4.1, React 19.3.1,
`@vitejs/plugin-react` 6.3.1, `nitro` 3.0.261103-rc, Zod 4.6.7.

| Lane                                                                        | Initial JS on `/long-prose` | Page-specific JS                                                        | `/long-prose` HTML | Client nav to `/long-prose`                            |
| --------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------- | ------------------ | ------------------------------------------------------ |
| A: `@mdx-js/rollup` module per page, `import.meta.glob` lazy map            | 412,514 B                   | 60,702 / 8,995 B page chunk; route chunk 884 B                          | 60,259 / 10,094 B  | 60,702 B static JS chunk, no server call               |
| B: `fumadocs-mdx` 16.0.0 + `fumadocs-core` 16.20.0, official Start way      | 624,455 B                   | 179,182 / 25,462 B page chunk (121,447 / 17,406 B without `_markdown`)  | 60,975 / 10,318 B  | 179,182 B JS + a 122 B server-function call            |
| C: MDX → hast in a `createServerFn`, rendered by `hast-util-to-jsx-runtime` | 380,418 B                   | none; renderer route chunk 29,545 / 10,065 B, shared by all pages       | 131,663 / 20,299 B | 94,674 B JSON from `/_serverFn/…` (needs a function)   |
| D: Start RSC, `renderServerComponent(<Page />)`                             | 375,817 B                   | none; route chunk 165 B; entry grows 350,510 → 375,652 B (+7.9 KB gzip) | 126,147 / 20,016 B | 62,206 B Flight from `/_serverFn/…` (needs a function) |

- **Does the prose ship as JS?** In A and B, yes. The A chunk is the page as `jsx()` calls, slightly larger than the
  source; the prose is in the HTML and again in the dehydrated loader data (a hast JSON tree, or a Flight payload). So
  every lane sends the prose twice on a cold load, as JS or as data, and the gzipped totals for A, C and D are within 1
  KB of 20 KB [measured]. Parsing JSON or Flight should cost less CPU than parsing and running a 60 KB JS module, but
  that is not measured [inference].
- **Per-page code splitting holds** in A and B. Each page is its own chunk, loaded only on that page, because the glob
  is non-eager. The entry and route chunks carry no page content: `grep "Section 20"` finds nothing in them. Start split
  each route's component into its own chunk without config [measured]. Router's automatic splitting splits `component`,
  `errorComponent` and `notFoundComponent` by default [docs].
- **Pending boundaries in prerendered HTML.** Rendering the page body through `React.lazy` left
  `<!--$?--><template id="B:0">` in the prerendered `<article>`, with the content streamed later in the document. The
  fix is the pattern `fumadocs` documents: resolve the module in the route `loader`, render it synchronously, and use
  `lazy` only for the first hydration in the browser. The demo inside `ComponentPreview` is still lazy and still
  streams. Preloading demos by name in the loader would remove that too [measured][inference].
- **Lane C's renderer:** a `mdxJsxFlowElement` with a capitalized name makes `hast-util-to-jsx-runtime` 2.3.7 throw
  "Cannot handle MDX estrees without `createEvaluater`". It resolves a capitalized name as an identifier
  (`findComponentFromName`). Converting each validated tag into a plain hast `element` whose `tagName` is the tag name
  fixed it [measured][source]. Importing `vocabulary.ts` into a client component pulled Zod into the route chunk (108
  KB, against 29.5 KB without it). Validate on the server and keep schemas out of client modules [measured].
- **Lane D works.** A `"use client"` demo rendered inside a server-rendered MDX page hydrated, and an async
  `ComponentSource` read its file with `node:fs` on the server. That is shadcn's Next model, verbatim [measured]. The
  docs say RSC is "experimental … and will remain so into early v1". They say "TanStack Start's custom serialization
  isn't available in server components yet" and do not mention prerendering or `"use client"` [docs].
- **Out-of-root content.** `fumadocs-mdx` accepted `dir: "../packages/pkg/docs"`. The build then failed with
  `Rolldown failed to resolve import "fumadocs-core/server" from ".../packages/pkg/docs/select.mdx"`, because Vite
  resolves a bare import from the importer's directory unless the package is in `resolve.dedupe`. Adding
  `resolve: { dedupe: ["fumadocs-core", "react", "react-dom"] }` fixed it [measured][source: Vite `tryNodeResolve`].
  Lane A's output imports only `react/jsx-runtime`, which resolved without dedupe [measured]. A pnpm workspace whose
  package has no such dependency should behave the same way [inference].
- **Build-time code inlining** (shadcn's `rehypeComponent`) works in lane A. A remark plugin after the guard adds a
  `code` attribute with the demo file's text, so the prerendered `<pre>` holds the source and the page chunk carries it
  as a string (`select` chunk 921 → 1,236 B) [measured]. Vite does not watch the demo file for that MDX module, so dev
  needs a reload when a demo changes. That is untested [inference].

### `fumadocs-mdx` on Start

- Setup per its docs: `fumadocsMdx()` before `tanstackStart()`, collections in app code through `fumadocs-mdx/macro`
  (`defineDocs({ dir })`, with a literal `dir`), and an optional `source.config.ts` for global MDX options [docs]. On
  React Router and TanStack Start, "a client component renders the content", and the route loader calls
  `docs.getPage(path)?.preload()` [docs]. `npm view fumadocs-mdx time` lists 16.0.0 as the newest release, one day old
  at review [measured].
- Every MDX module exports `frontmatter`, `toc`, `structuredData` and, by default, `_markdown` from Remark LLMs
  (`includeProcessedMarkdown`). All of them land in the client page chunk. The `_markdown` render function sits behind a
  server check, but its string still ships [measured: chunk `export{…}` list]. The docs warn that "the browser runs the
  whole module you import `docs` from, including the schema", which is why Zod is in the client route chunk
  [docs][measured].
- What it would add: a `meta.json` page tree, TOC, search data and LLM Markdown. Its guides use the `@/` alias, which
  the root `CLAUDE.md` Imports rule replaces with `#` [docs][source].

## Guardrails: MDX that is only Markdown plus declared tags

The vocabulary is one module of Zod 4 schemas, and the guard is a remark plugin that runs after `remark-mdx` [measured]:

```ts
// vocabulary.ts — the single declared vocabulary
export const demoName = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const vocabulary = {
  ComponentPreview: z.strictObject({ name: demoName, align: z.enum(["center", "start"]).optional() }),
  ComponentSource: z.strictObject({ name: demoName, title: z.string().optional() }),
  Callout: z.strictObject({ type: z.enum(["note", "warning"]).default("note") }),
} as const;
export type TagName = keyof typeof vocabulary;
export type TagProps<N extends TagName> = z.output<(typeof vocabulary)[N]>;
```

```ts
// guard.ts — fails the compile with a positioned message
export function remarkMdxGuard({ demoNames }: { demoNames: ReadonlySet<string> }) {
  return (tree: Root, file: VFile) => {
    visit(tree, (node: any) => {
      switch (node.type) {
        case "mdxjsEsm":
          file.fail("`import`/`export` is not allowed in docs MDX", node, "mdx-guard:esm");
        case "mdxFlowExpression":
        case "mdxTextExpression":
          if (node.data?.estree?.body?.length === 0) return; // `{/* comment */}` only
          file.fail(`Expression \`{${node.value}}\` is not allowed`, node, "mdx-guard:expression");
        case "mdxJsxFlowElement":
        case "mdxJsxTextElement": {
          if (!node.name || !Object.hasOwn(vocabulary, node.name))
            file.fail(`Unknown tag <${node.name ?? ""}>`, node, "mdx-guard:tag");
          const props: Record<string, unknown> = {};
          for (const attr of node.attributes) {
            if (attr.type !== "mdxJsxAttribute")
              file.fail("Spread attributes are not allowed", attr, "mdx-guard:spread");
            props[attr.name] = attrValue(attr, file); // "x" | bare → true | {literal} only; else file.fail
          }
          const result = vocabulary[node.name as TagName].safeParse(props);
          if (!result.success)
            file.fail(`<${node.name}> props:\n${z.prettifyError(result.error)}`, node, "mdx-guard:props");
          if ("name" in props && !demoNames.has(String(props.name)))
            file.fail(`name="${props.name}" matches no demo file`, node, "mdx-guard:demo");
        }
      }
    });
  };
}
```

`attrValue` accepts a string value, a bare attribute (`true`), or an expression whose `estree` is one `Literal` (`{3}`,
`{true}`, `{"x"}`), and fails on anything else.

- Run through `unified().use(remarkParse).use(remarkFrontmatter).use(remarkMdx).use(remarkMdxGuard)`, it passed the good
  page and a literal `name={"select-demo"}`. It rejected each of these with a line and column: `import fs from …`,
  `export const`, `{1 + 1}`, `<Unknown />`, raw `<div>`, an extra prop (`✖ Unrecognized key: "foo"`),
  `name={demos.first}`, `{...props}`, a `name` with no demo file, and an enum value outside the schema. A stray `{` in
  prose already fails in `remark-mdx` ("Unexpected end of file in expression") [measured: `node guard-test.ts`].
- As a `remarkPlugins` entry of `@mdx-js/rollup`, it failed `vite build`:
  `packages/pkg/docs/bad.mdx:8:1-8:38: <ComponentPreview name="nope-demo"> matches no demo file` [measured]. A remark
  plugin sees `mdxjsEsm` before the compiler turns it into code, so no `import` in a page ever runs, even at build
  [inference from the unified pipeline order].
- Raw HTML tags are JSX in MDX, so the same tag allowlist covers them. A lowercase `<div>` is rejected like any unknown
  name [measured].

## Package and app contract

- **One vocabulary:** tag names and Zod prop schemas live in one module that every site imports. That can be the shared
  shell package from [tanstack-start-docs-sites.md](tanstack-start-docs-sites.md) or a small `internal/` package of its
  own [inference]. The site's component map is typed against it, and `tsc` 7.0.2 reported both a missing `Callout`
  (TS2741) and a `name: number` prop (TS2322) [measured: `tsc -p tc/tsconfig.json`]:

  ```ts
  type Injected = { ComponentSource: { code: string } }; // added at build, not authored
  type TagComponents = {
    [N in TagName]: ComponentType<TagProps<N> & (N extends keyof Injected ? Injected[N] : {})>;
  };
  export const components = { ComponentPreview, ComponentSource, Callout } satisfies TagComponents;
  ```

  The same `satisfies Record<TagName, …>` on the Markdown-out handlers makes "every tag has a Markdown form" a type
  error too [inference, same mechanism].

- **Demo names:** a demo file's name is its `name`, as in shadcn's generated `ExamplesIndex`. The guard takes the set of
  demo names, read from the demos directory. The site's `ComponentPreview` maps names through a non-eager
  `import.meta.glob` to `lazy()` components, so each demo is its own chunk [measured][source: shadcn
  `examples/__components__`]. Browser demos live in `packages/<pkg>/docs/demos/`, per the
  [docs sites proposal](../proposals/docs-sites-architecture.md).
- **Audit:** the build already fails on the guard. A repo-wide check that needs no site build can run the same plugin
  over `packages/*/docs/**/*.mdx` as a `codefast` audit. The CLI Non-goal "hardcoding one project's policy" means it
  reads the vocabulary module and demo directories from the root config [source: `packages/cli/DECISIONS.md`]. The CLI
  parses TypeScript with `oxc-parser`. MDX would bring `remark-mdx` in as a new parser dependency of the CLI [source;
  inference].

## Tooling

- **`oxfmt`:** the catalog pins `^0.80.0`, npm latest is 0.82.0, and both behaved the same [measured]. The repo's
  `oxfmt.config.ts` applies `proseWrap: "always"` to `**/*.md` only, so top-level `.mdx` prose is left as written
  [source][measured]. The formatter still rewrites JSX: it indented the text inside `<Callout>` and wrapped it at 120.
  It turned `<Step>long text</Step>` into a multi-line element, changed `*` bullets to `-`, and reformatted the `tsx`
  fence body [measured: `oxfmt -c repo.json`]. The `<Step>` rewrite changes the MDX tree, from a text element inside a
  paragraph to a flow element holding a paragraph [measured: `node fmt-sem.mjs`]. The house style should put every tag
  on its own block lines, so the formatter has nothing to change [inference]. A `--check` run on the formatted file
  passed (idempotent). With `**/*.mdx` added to the override, top-level prose and frontmatter `description` wrap too
  [measured].
- **`oxlint`:** 1.95.0 (catalog) and 1.97.0 (latest) report "No files found to lint" for `.mdx` [measured]. Code shown
  on the site is linted only because it lives in real files, which this design already requires.
- **Types and editor:** TypeScript 7.0 "does not ship with an API". MDX, Vue, Astro and Svelte projects "will need to
  continue using TypeScript 6.0 for now", because Volar-based tools rely on the 6.0 API [docs].
  `@mdx-js/language-server` 0.6.4 is built on `@volar/language-server` ~2.4.0 [measured: `npm view`], and the installed
  `typescript` 7.0.2 exports only `.` and `./unstable/*` [source]. With no imports or expressions in pages, nothing in
  an `.mdx` file needs type checking. Props are checked by Zod at build, and the components and demos by `tsc`
  [inference]. Syntax highlighting in editors does not depend on TypeScript [inference, not verified].

## Navigation and frontmatter

- **Fumadocs `meta.json`:** `pages` lists the folder's items in order, and anything unlisted is excluded unless `...`
  (rest) appears. It also supports `---Separator---`, `[Text](https://…)` link items, `...folder` extraction, `!item`
  exclusion and `root` folders, and rejects duplicate URLs [docs]. shadcn keeps one `meta.json` per folder [source]. A
  frontmatter `order` number keeps ordering inside each page, which must be renumbered on insert. `meta.json` keeps it
  in one file per folder, where adding a page leaves the others alone [inference].
- `fumadocs-core` 16.20.0's `loader()` accepts `{ source: { files: VirtualFile[] } }`, pages and meta entries given as
  data. That lets the page tree come from `meta.json` files and validated frontmatter without `fumadocs-mdx`, inside a
  server function [source: `dist/index-*.d.ts`]. `fumadocs-core` peers `zod` "4.x.x", and its `source/schema` imports
  `zod` [source].
- **Zod 4:** `fumadocs-mdx` 16.0.0 depends on `zod ^4.6.7` and takes any Standard Schema; `pageSchema.extend({…})` is
  the documented pattern [measured: `npm view`][docs]. shadcn's `source.config.ts` TODO ("Fix this when we upgrade to
  zod v4") is about shadcn's own `zod ^3.25.76`, on `fumadocs-mdx` 15.0.12, so fumadocs needs no fix [source]. The
  frontmatter schema here is a `z.strictObject` parsed from the `yaml` node. Lane C's server function did that, and
  `fumadocs` reports failures as `[MDX] invalid frontmatter in …` [measured][docs].

## Markdown out (`llms.txt`, copy page)

- **shadcn's regex** (`lib/llm.ts`): `/<ComponentPreview[\s\S]*?name="([^"]+)"[\s\S]*?\/>/g` over the raw file, with
  `fs.readFileSync` of the demo [source]. On a page that shows a tag inside an ` ```mdx ` fence, it replaced the example
  as well and broke the fence. It left every tag it has no regex for (`<Callout>`, `<ComponentSource>`) and the
  frontmatter in the output [measured].
- **mdast serializer:** parse with `remark-mdx`, then replace each `mdxJsx*` node through a per-tag handler table. The
  handlers emit a `code` node with the demo source, or a `blockquote` whose first line is an `html` node `[!WARNING]` so
  the alert marker is not escaped. Drop the `yaml` node and stringify with `remark-gfm` + `remark-stringify`
  (`fences: true`). Fenced examples are untouched, the output is plain GFM, and a tag with no handler throws [measured:
  `node md-out.ts`]. A text node `[!WARNING]` came out escaped as `\[!WARNING]` [measured]. `fumadocs`' Remark LLMs
  keeps JSX as JSX unless a component defines `asMarkdown()` [docs].
- Recommend the serializer, as a prerendered server route per page plus `llms.txt`, run at build [inference; the server
  route mechanics are in [tanstack-start-docs-sites.md](tanstack-start-docs-sites.md)].

## Related notes

- [docs-authoring-format.md](docs-authoring-format.md) supplies the information architecture (Diátaxis) and the rule
  that shown code lives in real files, both adopted here. Its format comparison is the evidence behind this note's
  limits: MDX is not Markdown (a stray `{` fails), `tsc` and `oxlint` read nothing inside `.mdx`, and editor support
  needs TypeScript 6. The guard above answers its ESM and expression objection at build time [measured].
- [docs-content-pipeline.md](docs-content-pipeline.md) evaluates Content Collections + TanStack Markdown and does not
  adopt it. Its findings apply here: compiled MDX is JavaScript and cannot be loader data, Shiki runs at build time,
  heading ids come from `github-slugger`, twoslash needs TypeScript 6, and Pagefind indexes the built HTML. This note
  adds that a hast tree compiled from MDX can be loader data (lane C) [measured].
- [tanstack-start-docs-sites.md](tanstack-start-docs-sites.md) measured that importing a whole collection in a loader
  puts it in the client entry. With a non-eager `import.meta.glob` of MDX modules, no page content reached the entry or
  route chunks, so pages load per page with no server call [measured].

## Open questions for the owner

- Settled in the [docs sites proposal](../proposals/docs-sites-architecture.md): lane A, browser demos in
  `packages/<pkg>/docs/demos/` (Node examples in `examples/`), and the `oxfmt` `proseWrap: "always"` override extended
  to `**/*.mdx` with every tag on its own block lines.
- A `codefast` MDX audit adds `remark-mdx` to the CLI's dependencies. That is a CLI decision, next to "Parse TypeScript
  with `oxc-parser`" in [packages/cli/DECISIONS.md](../../packages/cli/DECISIONS.md).
- Not measured: Shiki-highlighted code inside lane A chunks (token spans as JSX may grow the chunk), JSON vs. JS parse
  time, dev-mode HMR when a demo changes, and `staticFunctionMiddleware` as a lane C/D client-navigation path.
- Seen once, not investigated: with `failOnError: true`, a prerender of a route that did not exist logged
  `[unhandledRejection] Error: Failed to fetch /docs/select` and `vite build` still exited 0 [measured].

## Sources

- Repo at `8a1441ef5`: `pnpm-workspace.yaml` catalog (`@tanstack/react-start` ^1.170.0, `@tanstack/react-router`
  ^1.170.46, `vite` ^8.4.0, `react` ^19.3.1, `zod` ^4.6.7, `typescript` ^7.0.2, `oxfmt` ^0.80.0, `oxlint` ^1.95.0,
  `nitro` 3.0.261029-rc); `oxfmt.config.ts`; `oxc.shared.ts`; `packages/*/DECISIONS.md` Charters and Non-goals;
  installed `@tanstack/react-start@1.170.0` `package.json` (exports `./rsc`, depends on `@tanstack/react-start-rsc`
  0.1.69) and `typescript@7.0.2` `package.json`.
- `npm view … version`, run 2026-12-08: `@tanstack/react-start` 1.170.1, `@tanstack/react-router` 1.171.0,
  `@tanstack/router-plugin` 1.170.1, `@tanstack/react-start-rsc` 0.1.70, `@vitejs/plugin-rsc` 0.5.41, `fumadocs-mdx`
  16.0.0, `fumadocs-core` 16.20.0, `@mdx-js/{mdx,rollup,react}` 3.1.1, `remark-mdx` 3.1.1, `remark-stringify` 11.0.0,
  `remark-frontmatter` 5.0.0, `remark-gfm` 4.0.1, `unist-util-visit` 5.2.0, `vite` 8.4.1, `react` 19.3.1, `zod` 4.6.7,
  `typescript` 7.0.2, `nitro` 3.0.261103-rc, `@vitejs/plugin-react` 6.3.1, `oxfmt` 0.82.0, `oxlint` 1.97.0,
  `@mdx-js/language-server` 0.6.4, `@mdx-js/language-service` 0.7.4; `fumadocs-mdx` `peerDependencies`, `dependencies`
  and `time`.
- TanStack Start docs, read 2026-12-08 via `https://tanstack.com/start/latest/llms.txt`: `guide/server-components.md`,
  `guide/static-server-functions.md`, `guide/rendering-markdown.md`, `guide/static-prerendering.md`, `guide/hosting.md`.
  TanStack Router via `https://tanstack.com/router/latest/llms.txt`: `guide/automatic-code-splitting.md`.
- Fumadocs docs, read 2026-12-08 via `https://www.fumadocs.dev/llms.txt`: `/docs/tanstack-start/manual-installation.md`,
  `/docs/mdx/vite.md`, `/docs/mdx/macro.md`, `/docs/mdx/collections.md`, `/docs/mdx/global.md`,
  `/docs/mdx/llms-full.txt` (built-in exports, postprocess, lazy loading), `/docs/tanstack-start/page-conventions.md`,
  `/docs/tanstack-start/integrations/content/custom.md`, `/docs/headless/mdx/remark-llms.md`. Installed
  `fumadocs-core@16.20.0` `dist/source/index.d.ts` and `dist/index-*.d.ts` (`StaticSource`, `VirtualFile`).
- Installed sources read: `hast-util-to-jsx-runtime@2.3.7` `lib/index.js` (`findComponentFromName`, `crashEstree`);
  `vite@8.4.1` `dist/node/chunks/node.js` (`tryNodeResolve`); `@tanstack/react-start-rsc` `dist/esm/index.d.ts`.
- shadcn checkout `/Users/valentino/Projects/shadcn-ui/ui` at `c666d3cf9`, `apps/v4`: `package.json` (Next 16.4.5,
  `fumadocs-mdx` 15.0.12, `fumadocs-core` 16.10.5, `zod` ^3.25.76), `source.config.ts`, `mdx-components.tsx`,
  `components/component-preview.tsx`, `components/component-source.tsx` (async, reads files at render), `lib/rehype.ts`
  (`rehypeComponent` exported but referenced nowhere else), `lib/llm.ts`, `app/(app)/llm/[[...slug]]/route.ts`,
  `examples/__index__.tsx` and `examples/__components__/*.tsx` (generated `React.lazy` map),
  `content/docs/**/meta.json`, `content/docs/components/base/select.mdx`.
- `https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/` (embedded languages, API,
  `@typescript/typescript6`).
- Scratch work in `/private/tmp/claude-501/s/713778795392/scratchpad/mdxr/`: `app/` (lanes A and C), `app-rsc/` (lane D,
  `@vitejs/plugin-rsc` 0.5.41, `react-server-dom-webpack` 19.3.1), `app-fd/` (lane B, plus `tc/` for the `tsc` 7.0.2
  contract check), `t/guard-test.ts`, `t/md-out.ts`, `t/fmt-sem.mjs`, `t/pagejs.mjs`, `t/pw/measure.mjs`
  (`playwright-core` 1.65.2 + local Chrome), `fmt/` (oxfmt 0.80.0 from the repo store and 0.82.0); build logs
  `build-*.log`.

## Revisit when

- TanStack Start declares Server Components stable, or documents RSC with prerendering. Lane D then has no
  runtime-function cost, and it is shadcn's model as written.
- `staticFunctionMiddleware` leaves experimental. Lane C's client navigation can then be static JSON.
- TypeScript 7.1 ships its API and `@mdx-js/language-server` (Volar) supports it.
- `oxfmt` changes how it prints JSX children in `.mdx`. Re-run `fmt-sem.mjs` on each bump.
- `fumadocs-mdx` documents server-only rendering on TanStack Start, or stops putting the schema and `structuredData` in
  the client chunk.
- A docs page grows past what a single JS chunk should carry, which favours lane C.
