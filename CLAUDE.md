# CLAUDE.md

House rules for working in this repository, one line per rule with the command that enforces it. Nested `CLAUDE.md`
files hold package-specific rules (`packages/di`, `packages/ui`, `apps/web`).

## Overview

A pnpm 12 + Turborepo monorepo publishing the `@codefast/*` packages; the flagship is `@codefast/di`. Develop on Node ≥
24.15, the floor every published package declares ([SUPPORT.md](SUPPORT.md#nodejs)). Layout is by audience: `packages/`
holds only published libraries, `internal/` private workspace packages (a new package starts there), `benchmarks/` the
benchmark suites, `apps/` deployed sites. The package list is in [README.md](README.md#packages).

## Toolchain (non-standard — read before assuming)

- Lint and format are Oxc — `oxlint` (type-aware, `--deny-warnings`) and `oxfmt` — not ESLint/Prettier.
- One TypeScript, native TypeScript 7 (`tsc`), type-checks and builds everything; it is also every package's consumer
  floor ([SUPPORT.md](SUPPORT.md#typescript)), so a `typescript` major bump raises that floor in the same PR.
- Libraries build with plain `tsc` (`tsconfig.build.json`) to per-file `dist/*.js` + `.d.ts`; Vite is only for browser
  bundles (`apps/web`, the benchmark viewer's browser lane). `pnpm cli:exports:generate` writes `exports` from `dist/`.
- A build loads only its runtime's ambient types: `types: ["node"]` only where the code runs on Node, and explicit
  resource management only in `di` and `di-testing`; copy a build config from a package in the same lane.
- `exactOptionalPropertyTypes` is on: an optional property that may receive `undefined` is typed `?: T | undefined`.
- No double assertions (`x as unknown as T`) in source or tests; keep a deliberate one with
  `// codefast-allow-double-assertion: <reason>` → `pnpm cli:audit:assertions`.

## Fast-moving dependencies (verify, don't recall)

`react`, `@tanstack/react-start`/`@tanstack/react-router`, `zod` and `typescript` are pinned at or near latest in the
`pnpm-workspace.yaml` catalog, so trained knowledge of their APIs may be stale. Before calling an API current,
deprecated or missing: read the pin from the catalog, compare it with `npm view <pkg> version`, and read the installed
`.d.ts` or source under `node_modules/.pnpm/<pkg>@<version>/`. Search changelogs only when the source does not say why.

**TanStack Start is where memory is most often wrong.** Before writing or reviewing `createServerFn`,
`createMiddleware`, `createStart`, server routes, loaders or request access:

1. Read `https://tanstack.com/start/latest/llms.txt` and fetch the `.md` pages it lists; the HTML docs are an empty SPA
   shell to a fetch.
2. Confirm the installed shape under `node_modules/.pnpm/@tanstack+*/` — here `createServerFn().validator()`, and
   `getRequestHeader`/`getRequest`/`setResponseHeader` from `@tanstack/react-start/server`.
3. Verify with the production build, `pnpm --filter @apps/web build`: only it denies a client-reachable import of
   `**/*.server.*` and prerenders, running route loaders at build time.

An HTTP endpoint is a server route (`createFileRoute(path)({ server: { handlers } })`); the cache, middleware and
per-visitor rules are in [apps/web/CLAUDE.md](apps/web/CLAUDE.md).

## Commands

```bash
pnpm build:packages   # build packages/* and internal/*; once on a fresh clone and after editing package src
pnpm dev              # every app and package in watch mode; builds nothing first
pnpm check-types      # tsc --noEmit across the repo
pnpm check            # check-types + format:check + knip, then lint; fixes nothing
pnpm check:fix        # build:packages, then lint:fix + format
pnpm verify           # build:packages, lint:fix, format, then check-types, test:coverage, knip and the bench checks
```

Turbo's `build`, `check-types` and `test*` tasks (not `test:watch`) build their workspace dependencies first; a bare
`pnpm lint` and `pnpm --filter <pkg> …` do not, and `apps/*`, `benchmarks/*` and type-aware lint read the built `dist/`.
After editing files from Bash (codegen, scripts, the CLI), run `pnpm format` and `pnpm lint:fix`: no hook formats them.

## Tests

A test lives under `tests/{unit,integration,e2e,types}/` at its `src/` path (`src/utils/dom.ts` →
`tests/unit/utils/dom.test.ts`); anywhere else Vitest never runs it. Helpers and the rest: [TESTING.md](TESTING.md). Run
one category with `pnpm --filter <pkg> test:unit`, one file with
`pnpm --filter <pkg> exec vitest run tests/unit/path/to.test.ts -t "name"`.

## Imports

- Internal imports are Node subpath imports from `package.json#imports` (`#components/button`, `#tests/…`); no tsconfig
  declares `paths`, and no Vite or Vitest config sets `resolve.tsconfigPaths`.
- The prefix is a bare `#`, never `#/`: the shipped `dist/` keeps it verbatim, and Node below 24.14 rejects `#/` →
  `pnpm cli:audit:publish`.
- Each `#*` target lists `./src/*` first, then its extension candidates; `packages/*` tsconfigs set
  `customConditions: ["source"]`; the `types` and `default` lanes are single `dist/` strings and never point at `src`;
  never rename `source` to `development`, which bundlers enable in every consumer's dev build. Why each holds:
  [packages/typescript-config/DECISIONS.md](packages/typescript-config/DECISIONS.md).
- `benchmarks/*` keep `src/` flat — one `<group>.ts` per module, never an `index.ts` — because tsx reads only the first
  candidate.
- Keep `import type` separate from value imports.
- React imports are named only (no `import * as React`, no default `React`, no bare `React.*` type); Zod is a namespace
  import (`import * as z from "zod"`) → `pnpm cli:audit:imports`.

## Comments (TSDoc)

- Three lines at most: state the why, never restate the what or the types; a longer argument belongs in the package's
  `ARCHITECTURE.md` or the PR.
- No numbers (benchmark figures, percentages, byte counts) and no history (`used to`, `previously`) in a source comment.
- A source comment never points at a document (`see ARCHITECTURE.md`, a section number); it states the invariant.
- Every export in `packages/*/src` has a doc comment whose summary is a third-person fragment ending in a period
  (`Creates a …`), or a noun phrase for a non-function — never an imperative.
- Say **appearance** for the user's preference (Light/Dark/Auto) and **color scheme** for the resolved value, not
  "theme".
- TSDoc is parsed: put code-ish text and a loose `@`, `{`, `}` or `>` in backticks, never backslash-escaped, and never
  wrap a code span across lines; a `{@link}` must keep resolving.
- Block tags only where they add what the type cannot (`@remarks`, `@example`, `@deprecated`, `@see`, `@throws`,
  `@defaultValue`); never hand-write or remove `@since`, which the release stamps as the last tag.
- A section divider is one line, `// ── Title ─…─` ending at column 120, used only where a file renders several members
  of one family, titled with a noun phrase (`Component: X`, `Props`, `Helpers`).
- No commented-out code; a `TODO`/`FIXME` states why or links an issue.
- `pnpm cli:audit:comments` enforces TSDoc grammar, `{type}` payloads, `@param` all-or-none, document pointers and
  divider shape (`--fix` repads dividers); `pnpm cli:audit:since-versions` checks every `@since`.

## API naming

Check every public API you add or touch against these:

- No `I`/`T` prefix and no `Impl` suffix (`Container`, `DefaultContainer`); a type parameter is named for what it holds
  (`Value`, `Deps`, `Result`), not `T`.
- A display name is `<namespace>:<Name>` — PascalCase for a `token()` or module, camelCase for a `tag()` key →
  `pnpm cli:audit:di-display-names`.
- Name by role and never lie (`options` for a hard criterion, `renderX` for a render function); no filler suffix such as
  `Type`.
- Properties and types are nouns; side-effecting functions are imperative verbs; handlers are `onX`.
- Booleans read as assertions (`isTrackingAllowed`) or as option-bag instructions (`trackPageViews`).
- Hooks take `XxxOptions` and return `XxxResult`; `Props` is for components only.
- A weak type carries its unit or role in the name (`sizeInPixels`, `retryDelayMs`).
- Precedent beats these rules: names locked by JS, React, Radix or an upstream contract stay verbatim (`opts` on
  Carousel, `tv`/`twMerge`, `create*`, `use*`).
- A `*Props` type takes one of three forms ([packages/ui/DECISIONS.md](packages/ui/DECISIONS.md)) →
  `pnpm cli:audit:props`.
- After a mass rename, check for a local it now shadows.

## Writing docs

A package's docs follow its lineage: why it exists, what was decided, what it promises, how it is built, the evidence,
how to use it, what changed. Each layer derives from the one above it and never restates it.

| Zone      | Files                                                               | Written by                                              |
| --------- | ------------------------------------------------------------------- | ------------------------------------------------------- |
| Source    | `DECISIONS.md` (charter, then decisions), `spec/`, `proposals/`     | The owner; an agent drafts only when asked that session |
| Derived   | `README.md`, `ARCHITECTURE.md`, `CONTRIBUTING.md`, examples, agents | Agents may edit, in the change that alters the subject  |
| Generated | `CHANGELOG.md`, `RESULTS.md`, any list a command can produce        | A command, never by hand                                |
| Scratch   | PR description, commit body                                         | Anyone; never rendered, never cited                     |

- One fact, one home: link to it, never restate it. A finding from a session goes in the PR, not a doc.
- No history in a living doc (`used to`, `no longer`, `previously`, dated notes) — git keeps it.
- No figures outside a benchmark's `RESULTS.md`; no hand-kept counts, versions or file lists — name the command.
- A spec states behaviour and links its _why_ to a `DECISIONS.md` heading; a spec change names its decision.
- A decision is never edited once settled; a new one supersedes it. An unbuilt goal is a proposal with a status.
- Call a rule enforced only when a named command fails on it. `pnpm cli:audit:docs` checks the mechanical part.
- Caps: this file 150 lines, a nested `CLAUDE.md` 40, a changeset 60 words (150 for a breaking change).
- Cite a section by linking its heading, never a number or a hand-written anchor → `pnpm cli:audit:links`.

## Releases

Changesets version each package on its own track; commits follow Conventional Commits (commitlint). The policy, the
changeset rules and the publish flow are in the `release` skill. Read the pre-release state, never assume it:
`test -f .changeset/pre.json && echo "pre mode" || echo "normal mode"`.
