# Proposal — Docs Sites Architecture

**Status:** Built — this is the plan that the sites started from, and they differ from it by now.
[How they work](../../internal/docs-shell/ARCHITECTURE.md) is in the shell's architecture, and
[the rollout issue](https://github.com/codefastlabs/codefast/issues/1374) holds each step and what is left.

The docs sites are rebuilt from scratch: a hub at `codefastlabs.com` and one subdomain per published package, drawn in
the "Codefast sites" design. This proposal fixes the parts, the boundary each one owns, the data that flows between
them, the checks that hold them together and the order to build them in. Every choice rests on a dated research note
under [docs/research](../research); a fact lives there, and this page links to it.

## Principles

- **One owner per concern.** Each package below owns one job; changing a renderer, a highlighter or a tag touches that
  package and nothing else.
- **Authored pages come only from `packages/<pkg>/docs/`.** `README.md`, `CHANGELOG.md`, `DECISIONS.md`,
  `ARCHITECTURE.md` and `spec/` stay on GitHub, and the sites link to them there
  ([docs rule](../../.claude/rules/docs.md)). Generated data (API reference, captured output) reaches a site only
  through the generator that owns it.
- **Shown code is checked code.** Every snippet, demo and captured output comes from a real file that `tsc`, `oxlint` or
  a test covers; a page names it and never inlines it.
- **Official paths only.** Each library is used the way its own docs describe, on the stack the owner fixed: TanStack
  Start and TanStack libraries, React 19, Vite 8, native TypeScript 7, Zod 4, Tailwind 4, `@codefast/ui`.
- **Fix at the source.** A problem is solved in the package that owns it (an example's output, a storage backend), never
  worked around in a site.
- **Every page is prerendered.** Content changes only with a release, and a release rebuilds its site.

## Layout

```text
packages/<pkg>/
  docs/                    authored site content, versioned with the package
    <language>/            the pages in one language; English is in en/, and a translation sits at the same path
      index.mdx            the package site's home page
      meta.json            page order for this folder
      guides/              the Guides tab, one folder per Diátaxis kind, each with its meta.json
        tutorials/<page>.mdx
        how-to/<page>.mdx
        explanation/<page>.mdx
      examples/<page>.mdx  one page per Node example (di): prose around the example's code and captured output
    demos/<name>.tsx       browser demos the pages name (ui, tv, theme, tracking), the same in every language
  examples/                Node examples the pages name (di), each with its captured output beside it
internal/
  docs-content/            MDX compiler: vocabulary, guard, Shiki, slugs, nav tree, Markdown out, search metadata
  docs-shell/              React shell: layout, header, footer, switcher, ⌘K, tag components, route and prerender helpers
  docs-api/                API reference extractor: emitted .d.ts → JSON
  docs-capture/            runs examples and CLI commands, writes their output and the cli and preset reference JSON,
                           fails --check on drift
apps/
  hub/                     codefastlabs.com; its own pages (home, brand, privacy) are MDX in the app, and Dấu is an
                           external link to its own site, kept as one hub config value
  <pkg>/                   one thin Start app per published package
```

## Packages and what each owns

| Part                    | Owns                                                                                                                                                                                                                                  | Never does                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `packages/<pkg>/docs/`  | The package site's home and its user-facing pages (Diátaxis tutorials, how-to guides, and explanation no `DECISIONS.md` or `ARCHITECTURE.md` owns), `meta.json` order, browser demos                                                  | Restate a decision, a spec or the API; hold code inside MDX    |
| `internal/docs-content` | The tag vocabulary (Zod schemas), the remark guard, `@mdx-js/rollup` setup, Shiki at build time, `github-slugger` ids, TOC, nav tree from `meta.json`, Markdown out for `llms.txt`, search metadata                                   | Import React components; know which site it runs in            |
| `internal/docs-shell`   | Layout and chrome from the design, one React component per vocabulary tag, the generated API page type, head/canonical helpers, the prerender config factory, the page check after prerendering, site decisions                       | Parse content; hold package-specific text                      |
| `internal/docs-api`     | Reading each `package.json#exports` `types` target from `dist/` with TypeScript 7's type-server API into JSON during a site build                                                                                                     | Run inside `@codefast/cli`; pull in a second TypeScript        |
| `internal/docs-capture` | Running examples and CLI commands and writing their output beside them; writing the cli command reference from `describeCommands()` and the typescript-config preset reference from the preset JSON files; failing `--check` on drift | Normalize nondeterministic output; that is fixed in the source |
| `apps/<site>`           | Its routes, site config (package, domain, which GitHub files it links to), Vercel project; the hub also its own pages                                                                                                                 | Read markdown outside `docs/`; define tags or styles           |

Why each tool lives in `internal/` rather than `@codefast/cli`: the extractor type-checks, which the CLI Charter lists
as a Non-goal, and the guard and capture carry this repo's own policy
([api-reference-generation.md](../research/api-reference-generation.md),
[mdx-docs-on-tanstack-start.md](../research/mdx-docs-on-tanstack-start.md)).

**Demos are type-checked where they live.** A package that keeps `docs/demos/*.tsx` includes `docs/**` and `**/*.tsx` in
its `tsconfig.json` (di, cli and di-testing include only `**/*.ts` today), and the site's Tailwind sources scan that
folder. Node examples stay in `examples/`, which their package already checks.

## Content format

From [mdx-docs-on-tanstack-start.md](../research/mdx-docs-on-tanstack-start.md), on the shadcn model:

- A page is MDX with a `z.strictObject` frontmatter (title, description, links) and prose, plus tags from one
  vocabulary, such as `<ComponentPreview name>`, `<ComponentSource name>`, `<CodeTabs>` and `<Steps>`. A package home
  adds home tags (hero, feature grid, demo).
- The guard fails the build, with file, line and column, on `import`/`export`, expressions other than comments, unknown
  or raw HTML tags, spread or non-literal props, props that fail the tag's schema, a `name` that matches no demo, and a
  tag that does not sit on its own block line.
- The shell's tag map is typed `satisfies` the vocabulary, so `tsc` fails on a missing tag or a wrong prop type.
- `oxfmt`'s `proseWrap: "always"` override extends to `**/*.mdx`, and a regression test formats and re-parses a sample
  containing every tag.
- Markdown for `llms.txt` and "copy page" comes from an mdast serializer that swaps each tag for its demo source, never
  a regex.
- A package's home page is `docs/en/index.mdx` with home tags, not a page in its app, so the home is versioned with the
  package and deployed from the same tag as the rest of `docs/`; its interactive parts are demos in `docs/demos/`.
- Each site's tabs are Overview (the home), Guides, one reference tab of its own (Components for ui, Examples for di,
  Commands for cli, Presets for typescript-config), and API for packages with a runtime API. Shown code names its file
  and a `#region`, never line numbers.
- Information architecture follows Diátaxis ([docs-authoring-format.md](../research/docs-authoring-format.md)); a folder
  exists only once its first page does.

## Rendering on TanStack Start

From [tanstack-start-docs-sites.md](../research/tanstack-start-docs-sites.md) and
[mdx-docs-on-tanstack-start.md](../research/mdx-docs-on-tanstack-start.md):

- Each page compiles to its own chunk through a non-eager `import.meta.glob`; the route `loader` resolves the page
  module and the demos it names, so prerendered HTML has no pending Suspense boundary, and client navigation loads
  static chunks with no server call.
- The renderer sits behind `docs-content`'s output, so moving to Start's React Server Components later replaces only the
  renderer.
- Every route prerenders with Nitro's `vercel` preset. Canonical links are set only in leaf routes; prerendering lists
  its pages instead of crawling, so no `?` or `#` path is written; any paged list uses a path param; the sitemap is
  generated from the nav tree; a check after prerendering fails when an expected page is missing, because Start's queue
  does not propagate a failed page.
- Demos render as real components with their source shown from the same file
  ([live-code-and-demos.md](../research/live-code-and-demos.md)). A below-the-fold demo may use `<Hydrate>`, which is
  experimental, only after it is tested under the appearance provider.
- Each site links to the GitHub files its package has (README, DECISIONS, ARCHITECTURE, spec, CHANGELOG) from one "On
  GitHub" shell part, listed in site config. Those links point at the deployed release tag, so they match the pages;
  "Edit on GitHub" points at `main`, and the version badge links to the CHANGELOG there.

## Generated content

- **API reference:** `docs-api` builds JSON from the `dist/` of the release being deployed, inside the site build, so it
  is never committed and always matches the version badge. The shell renders it as the API page type. Comments are
  parsed with `@microsoft/tsdoc`. The extractor and the CLI's type server both import `typescript/sync`.
- **Captured output:** committed beside its example as a generated file. Every `di` example whose output differs between
  runs gets a seeded id source and an injected clock in the example itself; CLI captures use `--json` or a fixed elapsed
  time. Rerunning every example measured which ones differ
  ([live-code-and-demos.md](../research/live-code-and-demos.md)); `docs-capture --check` keeps the list current.
- **cli command reference:** `@codefast/cli` exports `describeCommands()`, plain data built from its own command specs
  and its audit list (name, description, target, flags, options), which `runCli` also builds its program from.
  `docs-capture` writes it to JSON for the cli site; `--help` text and Commander internals are not a source. Flag
  defaults and the per-audit chips in the design need fields on the spec first, or they are left out.
- **typescript-config preset reference:** the preset list from `package.json#exports`, each description from its
  `display`, and the resolved options merged along `extends`, with `library-build` shown as the overlay on `library`.
  `tsc --showConfig` is not the source: TypeScript 7.0.2 drops `next.json`'s `plugins`, adds implied options and
  lowercases values.

## Shared preferences across subdomains

From [cross-subdomain-preferences.md](../research/cross-subdomain-preferences.md): the appearance preference and the
consent record move to cookies on `Domain=codefastlabs.com`, read before paint by the inline head scripts, with a
host-only fallback on preview hosts.

- `@codefast/theme` gains a declarative `storage` option on the provider and the script; `@codefast/tracking` gains a
  cookie `ConsentStorage` and a storage option on the runtime and the bootstrap. Both read the cookie first and fall
  back to the old `localStorage` value while visitors migrate.
- They ship in the same change as their first consumer, `docs-shell`, as tracking's "Every exported API ships with a
  real call site" requires.
- Open tabs on other subdomains stay in step through the Cookie Store `change` event where supported and a re-read on
  `visibilitychange` elsewhere, since `BroadcastChannel` and the `storage` event stop at the origin.
- Lifetimes: the consent record lasts 180 days from its `timestamp`, a grant and a refusal alike, and the runtime asks
  again once it is older, whatever the cookie's `Max-Age` says. The appearance cookie lasts 400 days, holds only `light`
  or `dark`, and is deleted when the visitor picks `automatic`. Neither needs consent; the privacy page lists both.
- Safari deletes cookies a script wrote after 7 days with no interaction on `codefastlabs.com`, while cookies set by a
  same-origin server response survive. Each site therefore has one route, owned by `docs-shell`, that re-sets the
  consent and appearance cookies the request already carries, after validating the record with `isConsentRecord`; the
  shell calls it once per session and after each change. Pages stay prerendered, and the route never reads a cookie to
  gate anything.
- The consent banner states that the choice covers every `codefastlabs.com` site, so a new package site asks no one
  again. A wording change bumps `noticeVersion` and asks no one; a new purpose, controller or analytics vendor bumps
  `policyVersion` and asks everyone again. GPC never prompts.
- Both analytics destinations wait for consent where the region asks for it first: Vercel Analytics keeps
  `consentRequirement: "required"`, and GA4 runs in basic Consent Mode, so `docs-shell` calls `loadGtagScript` only
  after analytics is granted and never mounts the gtag bootstrap, which always loads the tag.

## Search

Pagefind indexes each site's built HTML, and every site's ⌘K asks the index of each live site, so a search from any site
reaches all packages ([docs-content-pipeline.md](../research/docs-content-pipeline.md)). A site reads the index of
another subdomain only where that is served with CORS for its origin.

## Deploy

- One Vercel project per site, with no Git connection; pull requests get no Vercel preview.
- A push to `main` deploys each site Turbo reports affected since the last successful deploy, and the release workflow
  redeploys each published stable package's site; both build from the commit with `turbo run build` and run
  `vercel deploy --prebuilt --prod` ([decision](../../internal/docs-shell/DECISIONS.md#package-sites-build-from-main)).
- The workflow fetches tags, from which the shell dates each release.

## Checks

| Check                                                | Fails on                                                             |
| ---------------------------------------------------- | -------------------------------------------------------------------- |
| MDX guard (in every site build and a `--check` lane) | Anything outside the vocabulary; a `name` with no demo; a split tag  |
| `tsc` over the shell's tag map                       | A tag the vocabulary declares but the shell lacks, or a wrong type   |
| `tsc` over `docs/demos`                              | A demo that does not type-check (needs the tsconfig change above)    |
| `oxfmt` regression test for tags                     | A formatter change that alters an MDX tree                           |
| `docs-capture --check`                               | Captured output that differs from a fresh run                        |
| Page check after prerendering                        | A page in the nav tree with no prerendered file                      |
| `audit:docs` and `audit:links` over `.mdx`           | History phrasing, figures and broken links in `docs/**/*.mdx`        |
| Import rule for `apps/*`                             | A site importing markdown from outside `packages/*/docs/` or its own |

The audits run in `pnpm cli:audit` and the import rule in `pnpm lint`; CI runs both, and the tests. A link to a page of
the site itself is the guard's to check, since only the build knows every page.

## Decisions to record

- `internal/docs-shell/DECISIONS.md`, the home for site-wide decisions: guarded MDX on the shadcn model, one app per
  site on TanStack Start, prerender everywhere, deploy per release. The docs rule already holds "authored pages only
  from `docs/`".
- `@codefast/theme`: a decision superseding "The preference lives in `localStorage`", and the Charter goal that rules
  out cookies amended with it.
- `@codefast/tracking`: spec-consent allows an encoded cookie record and gains a maximum decision age; the re-issue
  route in `docs-shell` is recorded as not a consent-cookie mirror, since it writes back the one cookie unchanged.
- `packages/di`: examples are deterministic.
- `@codefast/cli`: the two docs audits cover `.mdx`; `describeCommands()` is public API, with a changeset.
- Lane A (one MDX chunk per page) is the content lane; the hast-as-data lane is the named fallback, per the MDX note.

## Order of work

Where each step stands, what is left and the PRs behind it:
[the rollout issue](https://github.com/codefastlabs/codefast/issues/1374).

1. Package groundwork: deterministic `di` examples; the `theme` and `tracking` decisions recorded, with cookie lifetimes
   chosen.
2. `internal/docs-content` with the vocabulary, guard, nav tree and Markdown out, tested on one real `packages/ui/docs`
   page.
3. `internal/docs-shell` with the `theme` and `tracking` storage options it consumes, and two sites, hub and `ui`,
   deployed as previews: client navigation, 404, `<Hydrate>` under the appearance provider, search across both with the
   index location settled, deploy from a test release tag.
4. `internal/docs-api` and `internal/docs-capture` with `describeCommands()`, then the remaining package sites.
5. Remove `apps/web` once the hub replaces it, with every reference to it: root `CLAUDE.md` and `README.md`,
   `.claude/rules/web.md`, the agents and commands that name it, `.claude/launch.json`, `knip.json`, `turbo.jsonc`, and
   tracking's `DECISIONS.md` call-site record.

The `_ga` withdrawal bug in `@codefast/tracking` (host cleared, parent domain left) is a shipped spec violation, fixed
on its own with a changeset and not part of this proposal.

## Not in this proposal

- Start's React Server Components, an editable playground and twoslash hovers wait for upstream releases named in the
  research notes.
- `@codefast/ui`'s `Chart` moving to TanStack Charts is a separate ui change.
- TanStack Hotkeys waits until there are shortcuts beyond ⌘K.
- Benchmark pages: no site shows benchmark results until the benchmark rework settles what it publishes; a Benchmarks
  tab for `di` and `tv` is then a proposal of its own.

## Open questions

- None. Each choice above is the owner's to confirm when its decision is recorded.
