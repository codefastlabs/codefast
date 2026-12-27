# Docs authoring format for package docs

Which format should `packages/<pkg>/docs/` use so the files read well on GitHub, pass `oxfmt`, keep every code sample
type-checked and linted, allow only allowlisted components, round-trip to plain Markdown, and carry Zod-validated
frontmatter — and how should the pages be organised?

**Status:** Adopt (reviewed 2026-12-08) — Diátaxis for `docs/`, and code shown from real files; the file format itself
is decided in [mdx-docs-on-tanstack-start.md](mdx-docs-on-tanstack-start.md), which adopts guarded MDX.

- The format comparison below weighs how a file reads on GitHub. `docs/` is rendered only on the sites, so that
  criterion does not count, and a build-time guard answers MDX's ESM and expression objection; the comparison is
  evidence for the MDX note, not this note's verdict [inference].
- Code that lives in a real `.ts`/`.tsx` file is the only kind `tsc` and `oxlint` check, since neither reads code inside
  `.md` or `.mdx`; pages name demos and examples, never inline them [measured].
- `oxfmt` with `proseWrap: "always"` can change the meaning of directive and tag lines, so any tag syntax needs a format
  regression test [measured].
- Information architecture: Diátaxis, mapped onto the lineage zones so `docs/` (the Site zone) holds the site home,
  tutorials, how-to guides and the explanation that `DECISIONS.md` and `ARCHITECTURE.md` do not already own [docs:
  Diátaxis] [inference].

## Candidates

| Criterion                       | MDX 3 (`@mdx-js/mdx` 3.1.1)                       | Markdoc (`@markdoc/markdoc` 0.7.0)                    | GFM + `remark-directive` 4.0.0                        | GFM + file-referenced fences                |
| ------------------------------- | ------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------- |
| (a) Reads on github.com / npm   | Source view; `import`/JSX shown raw               | Renders; `{% %}` tags shown as text                   | Renders; `:::name` lines shown as text                | Renders natively                            |
| (b) `oxfmt`                     | Formats `.mdx`, including JSX                     | No `.mdoc` support; works via `associations` or `.md` | Formats; breaks long leaf/text directives             | Formats; reformats fence bodies             |
| (c) `tsc` / `oxlint` on code    | Neither; MDX type-checking needs TS 6             | Neither on inline code; same file-sync as last column | Neither on inline code; same file-sync as last column | Yes: the code is a real file in the package |
| (d) Allowlist, not arbitrary JS | No: ESM and expressions execute                   | Yes: schema, `validate()` reports unknown tags        | Yes, with a custom plugin that rejects unknown names  | Yes: fence meta is data                     |
| (e) Round-trip to plain `.md`   | Custom JSX serializer; ESM/expressions lost       | Built-in `renderers.md` with per-tag handlers         | `mdast` → `remark-stringify` with a directive handler | Already plain `.md`                         |
| (f) Frontmatter + Zod 4         | Needs `remark-frontmatter` + an MDX export plugin | Raw YAML string in `ast.attributes.frontmatter`       | `remark-frontmatter` YAML node                        | Same as directives                          |
| Parser shared with GitHub's GFM | No (MDX dialect)                                  | No (markdown-it 15; no task lists or bare autolinks)  | micromark/`remark-gfm` (GFM)                          | micromark/`remark-gfm` (GFM)                |

### MDX 3

- MDX is not Markdown: indented code, autolinks and HTML do not work, and unescaped `<` and `{` must be escaped;
  "Expressions can contain whole JavaScript programs" [docs].
- Compiling prose containing `Use a { brace` fails with "Unexpected end of file in expression"; an
  `import fs from "node:fs"` in the document ran at `evaluate()` and its export was readable; an unknown `<Unknown />`
  fails only at render time, "Expected component `Unknown` to be defined" [measured: `node t3.mjs` with `@mdx-js/mdx`
  3.1.1, React 19.3.1]. An allowlist is therefore a custom lint over the MDX AST, not a property of the format
  [inference].
- TypeScript 7.0's announcement: "Projects using Vue, MDX, Astro, Svelte, and others will need to continue using
  TypeScript 6.0 for now", because embedding tools such as Volar need a stable programmatic API, expected in 7.1 [docs].
  7.0.2 exports only `typescript/unstable/*` entry points [source: installed `package.json#exports`].
  `npm view typescript version` is 7.0.2 [measured], so MDX type-checking would add a second TypeScript, against the
  one-TypeScript rule in the root `CLAUDE.md` [inference].
- `oxlint` 1.95.0 reports "No files found to lint" for `.md` and `.mdx`; its docs list only JS/TS, JSX/TSX and the
  `<script>` blocks of `.vue`, `.svelte` and `.astro` [measured, docs].
- `oxfmt` 0.80.0 formats `.mdx`, including reflowing JSX props and fence bodies [measured].
- `github/markup` lists `.markdown, .mdown, .mkdn, .md` as Markdown; `.mdx` is absent [docs], and a GitHub blob view of
  an `.mdx` file shows `import`/`export` lines and setext markers as raw source [measured: WebFetch of the mdx-js
  repository's `what-is-mdx.mdx`].

### Markdoc

- Declarative by design: "does not allow mixing arbitrary code and content" [docs]. With a schema, `validate()` returned
  `tag-undefined`, `attribute-type-invalid`, `attribute-value-invalid` and `attribute-undefined` errors; raw `<script>`
  became escaped text; `renderers.react` rendered a mapped component under React 19.3.1 [measured: `t2.mjs`, `t4.mjs`].
  `transform()` alone silently drops an unknown tag, so the build must fail on `validate()` [measured].
- 0.7.0 (released 2026-12-03) added `Markdoc.renderers.md`, "CommonMark with GFM tables and strikethrough", with
  `handlers` per custom component, aimed at serving docs to LLMs [docs]; the built-in nodes round-tripped [measured].
- Parses GFM pipe tables and strikethrough but left `- [ ] task` as literal text and a bare URL unlinked [measured]; its
  syntax page documents CommonMark plus tags and does not mention GFM [docs].
- `oxfmt` does not recognise `.mdoc` ("Expected at least one target file"); an `associations` entry
  `{ files: ["**/*.mdoc"], language: "markdown" }` formats it, and long `{% %}` tag lines are left unwrapped [measured,
  source: `configuration_schema.json`].
- Frontmatter arrives as a raw YAML string [measured]. On GitHub a `.md` file shows tags as literal `{% … %}` [inference
  from `github/markup` rendering CommonMark].

### GFM + generic directives

- `remark-directive` does not render anything ("create your own plugin") and follows the CommonMark "generic directives
  proposal", which is not part of CommonMark or GFM [docs]. The plugin itself has no XSS openings; handlers written for
  it are not covered by that claim [docs].
- "The label and attributes in a leaf or container cannot include line endings" [docs: `micromark-extension-directive`
  4.0.0 readme]. `oxfmt` 0.80.0 and 0.82.0 with `proseWrap: "always"` wrapped a long `::example{…}` leaf directive and a
  `:kbd[…]{…}` text directive onto a second line; re-parsing the output with `remark-directive` turned the leaf
  directive into a paragraph [measured: `node t1.mjs` on input and output]. Container directives (`:::tabs{…}` with a
  long attribute line, and their closing `:::`) kept their lines and still parsed [measured]; the mechanism is not
  documented, so a regression test should pin it [inference].
- GitHub alerts (`> [!NOTE]`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`) are native GFM on GitHub [docs], survive `oxfmt`
  and parse as blockquotes for the site to map [measured]. npm renders `README.md` as GFM "via GitHub's API" [docs], so
  alerts likely render there too [inference, not verified].

### GFM + file-referenced fences

- A fence's info string after the language is free text in GFM; `oxfmt` keeps `ts file="…" title="…"` meta intact and
  formats the body [measured]. A site plugin can read the meta from the `code` node's `meta` field [inference].
- The fence body must hold the code, not be empty, for GitHub and npm to show it [inference], so a sync command copies
  the file (or a named region) into the fence and a `--check` mode fails on drift — the shape of the repo's
  `exports:generate --check` [source: root `CLAUDE.md` hooks].
- The referenced file is ordinary package code: `packages/di/tsconfig.json` includes `**/*.ts`, so `tsc` already checks
  `examples/`, and `knip.json` lists `examples/**/*.ts` as entries [source]. `packages/tv` instead copies README samples
  into `tests/integration/conformance/readme-examples.test.ts`, the drift this approach removes [source].
- Off-the-shelf sync tools are thin: `embedme` 1.22.1 was last published 2022-09-07, and `markdown-code` 1.2.0 supports
  only line ranges (which drift on any edit) and shows 1 star [measured: `npm view`; docs]. A small `codefast` CLI
  command over `remark-parse` + `remark-gfm`, with `// #region name` markers, fits the existing audit set [inference].

### Frontmatter with Zod 4

All four options yield YAML text; parse it with `yaml` (2.9.1) and validate with a Zod 4 object [inference]. The pinned
`zod` 4.6.7 exports `toJSONSchema` and `prettifyError` [source: `zod@4.6.7` `v4/classic/external.d.ts`], so one schema
can fail the build with a readable message and publish a JSON Schema for editors [inference].

## Information architecture: Diátaxis

Diátaxis sorts docs by two questions — action or cognition, acquisition or application — into tutorials (learning by
doing), how-to guides (applying a skill), reference (applying knowledge) and explanation (study) [docs]. Reference
"describes the machinery", "should mirror the structure of the product", and can be partly generated from code;
explanation covers "design decisions, historical reasons, technical constraints" and alternatives [docs]. Adoption is
incremental: "you should [not] create empty structures … Don't do that" [docs].

| Diátaxis quadrant | Lineage zone | Home                                                                                              |
| ----------------- | ------------ | ------------------------------------------------------------------------------------------------- |
| Tutorial          | Site         | `packages/<pkg>/docs/en/guides/tutorials/*.mdx`; code from `docs/demos/` (browser) or `examples/` |
| How-to guide      | Site         | `packages/<pkg>/docs/en/guides/how-to/*.mdx`; code from `docs/demos/` (browser) or `examples/`    |
| Reference         | Source       | `spec/` in the repo, linked on GitHub; never restated in `docs/`                                  |
| Reference (API)   | Generated    | Produced from `.d.ts`/TSDoc by a command                                                          |
| Explanation (why) | Source       | `DECISIONS.md` in the repo, linked on GitHub                                                      |
| Explanation (how) | Derived      | `ARCHITECTURE.md`, linked on GitHub                                                               |
| Explanation       | Site         | `packages/<pkg>/docs/en/guides/explanation/*.mdx`, only for concepts neither of the above owns    |
| Site home         | Site         | `packages/<pkg>/docs/en/index.mdx`                                                                |
| Package landing   | Derived      | `README.md` at the package root (npm requires it there), linked on GitHub                         |
| Release notes     | Generated    | `CHANGELOG.md`, `RESULTS.md` — outside the four quadrants, linked on GitHub                       |

The site reads `packages/<pkg>/docs/` and nothing else: by the owner's decision, `README.md`, `CHANGELOG.md`,
`DECISIONS.md`, `ARCHITECTURE.md` and `spec/` are not rendered on the site, because GitHub already shows them; the site
links to them there. So `docs/` holds the site home, tutorials, how-to guides and leftover conceptual explanation,
written for users, and those files stay where they are as the repo's engineering record [inference, from the
one-fact-one-home rule in `.claude/rules/docs.md`]. `proposals/` stays off the site too. Create a quadrant folder only
when its first page exists [docs: Diátaxis].

## Open questions for the owner

- The zone for `docs/`, the tag vocabulary and where demos live are settled in the
  [docs sites proposal](../proposals/docs-sites-architecture.md).
- Not verified: alert rendering on npmjs.com. Not evaluated: twoslash-style type hovers, which depend on the classic
  TypeScript API that 7.0 replaces with `typescript/unstable/*`.

## Sources

- `pnpm-workspace.yaml` catalog at commit `8a1441ef5`: `typescript` ^7.0.2, `zod` ^4.6.7, `oxfmt` ^0.80.0, `oxlint`
  ^1.95.0, `react` ^19.3.1.
- `npm view <pkg> version`, run 2026-12-08: `@mdx-js/mdx` 3.1.1, `remark-mdx` 3.1.1, `@markdoc/markdoc` 0.7.0,
  `remark-directive` 4.0.0, `micromark-extension-directive` 4.0.0, `mdast-util-directive` 3.2.1, `remark-gfm` 4.0.1,
  `remark-parse` 11.0.0, `remark-frontmatter` 5.0.0, `unified` 11.0.5, `oxfmt` 0.82.0, `oxlint` 1.97.0, `typescript`
  7.0.2, `zod` 4.6.7, `yaml` 2.9.1, `embedme` 1.22.1, `markdown-code` 1.2.0, `remark-code-import` 1.2.0.
- Installed: `node_modules/.pnpm/oxfmt@0.80.0/.../configuration_schema.json` (`associations`, `proseWrap`,
  `embeddedLanguageFormatting`); `oxlint@1.95.0`; `zod@4.6.7/v4/classic/external.d.ts`.
- Scratch measurements (outside the repo): `oxfmt` 0.80.0 and 0.82.0 on sample `.md`, `.mdx`, `.mdoc` with
  `printWidth: 60, proseWrap: "always"`; `oxlint` 1.95.0 on `.md`/`.mdx`/`.ts`; Node scripts `t1.mjs` (remark-directive
  re-parse), `t2.mjs`/`t4.mjs`/`t5.mjs` (Markdoc validate, React render, `renderers.md`), `t3.mjs` (MDX compile and
  evaluate).
- https://oxc.rs/docs/guide/usage/formatter.html and https://oxc.rs/docs/guide/usage/linter.html (read 2026-12-08).
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ ("TypeScript and Embedded Languages").
- https://mdxjs.com/docs/what-is-mdx/ (MDX 3 docs).
- https://markdoc.dev/docs/overview, https://markdoc.dev/docs/syntax, https://github.com/markdoc/markdoc/releases
  (0.7.0, 0.6.0).
- https://github.com/remarkjs/remark-directive and the `micromark-extension-directive` 4.0.0 readme.
- https://github.com/github/markup (Markups list);
  https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax
  (Alerts); https://docs.npmjs.com/about-package-readme-files.
- https://github.com/scalvert/markdown-code (README).
- https://diataxis.fr/, https://diataxis.fr/compass/, https://diataxis.fr/how-to-use-diataxis/,
  https://diataxis.fr/reference/, https://diataxis.fr/explanation/.
- Repo files at `8a1441ef5`: `packages/di/tsconfig.json`, `packages/di/tsconfig.build.json`, `knip.json`,
  `packages/tv/tests/integration/conformance/readme-examples.test.ts`, `oxfmt.config.ts`.

## Revisit when

- TypeScript 7.1 ships its programmatic API and MDX tooling (Volar) supports it, removing the TS 6 requirement.
- `oxlint` lints code blocks in Markdown or MDX.
- An `oxfmt` release changes how directive or tag lines wrap (re-run the scratch test on each `oxfmt` bump).
- Markdoc parses GFM task lists and autolinks, or GitHub renders `.mdx`.
- Generic directives land in CommonMark or GFM.
