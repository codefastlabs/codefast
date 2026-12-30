# CLAUDE.md

House rules for working in this repository, one line per rule with the command that enforces it. Nested `CLAUDE.md`
files hold package-specific rules (`packages/di`, `packages/ui`).

## Overview

A pnpm 12 + Turborepo monorepo publishing the `@codefast/*` packages; the flagship is `@codefast/di`. Develop on Node ≥
24.15, the floor every published package declares ([SUPPORT.md](SUPPORT.md#nodejs)). Layout is by audience: `packages/`
holds only published libraries, `internal/` private workspace packages (a new package starts there), `benchmarks/` the
benchmark suites, `apps/` deployed sites. The package list is in [README.md](README.md#packages).

## Toolchain (non-standard — read before assuming)

- Lint and format are Oxc — `oxlint` (type-aware, `--deny-warnings`) and `oxfmt` — not ESLint/Prettier.
- One TypeScript, native TypeScript 7 (`tsc`), type-checks and builds everything; it is also every package's consumer
  floor ([SUPPORT.md](SUPPORT.md#typescript)), so a `typescript` major bump raises that floor in the same PR.
- Libraries build with plain `tsc` (`tsconfig.build.json`) to per-file `dist/*.js` + `.d.ts`; Vite is only for the
  browser bundles of `apps/*`. `pnpm cli:exports:generate` writes `exports` from `dist/`; `tv` and `internal/docs-*`
  list theirs by hand ([decision](internal/docs-shell/DECISIONS.md#a-docs-package-exports-only-what-someone-uses)).
- A build loads only its runtime's ambient types: `types: ["node"]` only where the code runs on Node, and explicit
  resource management only in `di` and `di-testing`; copy a build config from a package in the same lane.
- `exactOptionalPropertyTypes` is on: an optional property that may receive `undefined` is typed `?: T | undefined`.
- No double assertions (`x as unknown as T`) in source or tests; keep a deliberate one with
  `// codefast-allow-double-assertion: <reason>` → `pnpm cli:audit:assertions`.

## Dependencies (verify, don't recall)

The `pnpm-workspace.yaml` catalog pins dependencies at or near latest, so trained knowledge of any of them may be stale.
Before calling an API current, deprecated or missing, read sources that match the installed version, in this order:

1. The skill the package ships: `pnpm install` links it into `.claude/skills/pnpm-*` once `pnpm approve` grants it, and
   `pnpm permissions` lists what is granted or waiting.
2. The docs the package ships, through the library's own skill (`turborepo` reads `node_modules/turbo/docs/`).
3. The installed `.d.ts` or source under `node_modules/.pnpm/<pkg>@<version>/`, after comparing the catalog pin with
   `npm view <pkg> version`.

Library knowledge never goes in a hand-written skill: `.claude/skills/` holds this repo's own workflows and standards,
plus a library's official skill copied from its repository when the package does not ship it. For TanStack Start
(`apps/*`), also follow the verification steps in [.claude/rules/web.md](.claude/rules/web.md).

Answer a "should we use X?" question about a library, tool or platform API from current sources, not recall. When the
owner wants the answer kept, the `researcher` agent (`/research`) writes it as a
[research note](.claude/rules/docs.md#research-notes).

## Commands

```bash
pnpm build:packages   # build packages/* and internal/*; once on a fresh clone and after editing package src
pnpm dev              # every app's dev server, from package src; needs no build
pnpm check-types      # tsc --noEmit across the repo
pnpm check            # check-types + format:check + knip + docs-capture:check, then lint; fixes nothing
pnpm check:fix        # build:packages, then lint:fix + format
pnpm cli:audit        # run all 12 static/docs/comment/import/layer/props/publish audits
pnpm --filter @apps/ui site-check /api   # build a site and open the named pages in Chrome, or every page of it
pnpm verify           # build:packages, lint:fix, format, then check-types, test:coverage, knip, docs-capture:check,
                      # bench:check, audits, exports
```

Turbo's `build`, `check-types` and `test*` tasks (not `test:watch`) build their workspace dependencies first; a bare
`pnpm lint` and `pnpm --filter <pkg> …` do not, and `benchmarks/*`, every production build and type-aware lint read the
built `dist/`. Every dev server runs from `src/`, its Vite config included
([decision](internal/docs-shell/DECISIONS.md#a-dev-server-runs-from-source)), and so does a docs site's type-check.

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
- `imports` has one key per top-level folder: `#*` for `src/`, `#tests/*` for `tests/`, `#examples/*` for `examples/`.
- Each `#*` target lists `./src/*` first, then its extension candidates (code Node runs from source, a benchmark or a
  site's Vite config, maps to one `.ts` target; `internal/docs-shell`, which Vite loads too, has one target per tool);
  `packages/*` tsconfigs set `customConditions: ["source"]`; the `types` and `default` lanes are single `dist/` strings
  and never point at `src`; never rename `source` to `development`, which bundlers enable in every consumer's dev build.
  Why each holds: [packages/typescript-config/DECISIONS.md](packages/typescript-config/DECISIONS.md).
- Keep `import type` separate from value imports; React imports are named only, Zod is a namespace import
  (`import * as z from "zod"`) → `pnpm cli:audit:imports`.

## Scoped rules and Claude workflow

Path-scoped rules in `.claude/rules/` load on `Read`/`Edit`/`Write` of matching files (not `Glob`/`Grep` or a script in
`Bash`, so read the matching rule yourself when working from search output or editing through a script) and reload after
`/compact`:

- [.claude/rules/tsdoc-and-api.md](.claude/rules/tsdoc-and-api.md) — TSDoc comments, dividers, API naming
  (`packages/*/src/**`).
- [.claude/rules/docs.md](.claude/rules/docs.md) — Source/Derived/Generated doc zones, caps, prose and link audits
  (`**/*.md`, `.changeset/**`).
- [.claude/rules/di.md](.claude/rules/di.md) — DI decisions, spec, architecture and layer order (`packages/di/**`,
  `packages/di-testing/**`).
- [.claude/rules/ui-and-tv.md](.claude/rules/ui-and-tv.md) — Props, components, Tailwind RTL and `tv` hot paths
  (`packages/{ui,tv,theme}/**`).
- [.claude/rules/web.md](.claude/rules/web.md) — TanStack Start checks, prerendering and `*.server.*` boundary
  (`apps/**`, `internal/docs-shell/**`).
- [.claude/rules/benchmarks.md](.claude/rules/benchmarks.md) — The `internal/bench` method, `bench ab` verdicts and
  diagnosis (`benchmarks/**`).

Workflow helpers in `.claude/`:

- **Hooks** ([settings.json](.claude/settings.json)): `PostToolUse` formats edited files with `oxfmt`; `PreToolUse`
  reminds a `git commit` that touches `packages/*/src/` of a changeset. The audits and the exports check gate nothing
  locally: they run after a fresh build in `pnpm verify` and in CI.
- **Agents** (`.claude/agents/`): read-only `auditor`, `design-reviewer` (independent acceptance of the "Codefast sites"
  canvas and of sites against it), `researcher` (writes only `docs/research/`) plus lane specialists (`di-dev`,
  `ui-dev`, `web-dev`, `bench-analyst`).
- **Commands** (`.claude/commands/`): `/advisor` (compile a grounded brief before coding), `/audit` (run `auditor`),
  `/bench-ab` (run a controlled `bench ab` comparison), `/research` (run `researcher`).
- **Skills** (`.claude/skills/`): `commit` (commit a step, and what to run before the push), `design-review` (have
  `design-reviewer` accept a design or a site change), `canvas-check` (render canvas boards locally and check them
  before and during design review), `site-check` (measure or serve a docs site's build), `other-browsers` (try what a
  change adds in Firefox, Safari and on a simulated iPhone).

## Reasoning and verification discipline

- **Decisions and Non-goals first:** check the package's `DECISIONS.md` (including Charter, Non-goals, and Superseded
  entries) and `spec/` before proposing changes; stop and surface contradictions rather than working around them.
- **Root first, no symptom patching:** if a second fix on the same flow still fails or only fits observed symptoms, stop
  and trace the underlying mechanism (type inference, layer boundary, SSR/prerender split, or `dist/` staleness).
- **Verify before replying, separate gaps:** never rely on cached builds, truncated output, or unverified recall — run
  the matching checks (`pnpm check`, `pnpm cli:audit`, tests, or `pnpm --filter @apps/<site> build`) after the final
  edit, confirm symbol/API claims against files on disk, and explicitly state what was not verified in the same
  response; between fixes, lint and test only the files changed, and run the full set once, before the push.
- **Retract early when proven wrong:** if later evidence (files, logs, or tests) disproves an earlier claim,
  measurement, or proposal, open the very first sentence of the next reply with the error, its downstream impact, and
  the fix — never bury corrections or retract from guesswork alone.

## Releases

Changesets version each package on its own track; commits follow Conventional Commits (commitlint). The policy, the
changeset rules and the publish flow are in the `release` skill. Read the pre-release state, never assume it:
`test -f .changeset/pre.json && echo "pre mode" || echo "normal mode"`.
