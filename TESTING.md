# Testing taxonomy

Every test in `packages/*`, `internal/*` and `apps/*` lives under exactly one of four category directories. Each
`vitest.config.ts` includes only `tests/{unit,integration,e2e,types}/**/*.test.ts` (plus `.test.tsx` in React packages;
`apps/web` has no `e2e`), so a test anywhere else — under `src/`, directly under `tests/`, in another directory, or
named `*.spec.*` — is never run, and nothing reports it. Placement is the only guard.

## Categories

| Category        | Folder                 | What goes here                                                                                               | Environment      |
| --------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------- |
| **Unit**        | `tests/unit/**`        | Fast, isolated tests of one module, function or component. Mocks allowed. Most tests live here.              | `node` / `jsdom` |
| **Integration** | `tests/integration/**` | Several modules wired together in one process, with in-memory or temp I/O. No subprocesses, no real network. | `node` / `jsdom` |
| **E2E**         | `tests/e2e/**`         | Subprocesses, the built CLI binary or `dist`, real network and cross-process behaviour.                      | `node`           |
| **Type**        | `tests/types/**`       | Static tests with `expectTypeOf` that pin the public type surface; any runtime assertion is incidental.      | `node`           |

E2E is Node-only Vitest driving subprocesses and built binaries. There is no browser runner in the repo — no Playwright,
no browser-mode Vitest — so a test that needs a real browser needs that runner added first.

## Placement and naming

- Mirror the `src/` path inside the category: `src/utils/dom.ts` → `tests/unit/utils/dom.test.ts`.
- A test of a multi-module flow takes a flow name instead (`tests/integration/decorators.test.ts`), with no
  `.integration.` or `.e2e.` infix — the directory carries the category.
- Helpers and fixtures live under a category, in `tests/<category>/support/**` or `tests/<category>/fixtures/**`, and
  never match `*.test.*`. There is no top-level `tests/support/` or `tests/fixtures/`.
- Production code is imported through `#…` subpath imports, helpers through `#tests/…`.

## Scripts

Every package and app with a `vitest.config.ts` exposes the same scripts; an empty category passes
(`passWithNoTests: true`), so adding the first test of a category needs no config change.

```sh
pnpm --filter <pkg> test               # every category
pnpm --filter <pkg> test:unit          # tests/unit/**
pnpm --filter <pkg> test:integration   # tests/integration/**
pnpm --filter <pkg> test:e2e           # tests/e2e/**
pnpm --filter <pkg> test:type          # tests/types/**
pnpm --filter <pkg> test:coverage      # coverage (apps/web: its unit project only)
pnpm --filter <pkg> test:watch         # interactive watch
```

The root scripts of the same names (`pnpm test`, `pnpm test:unit`, …) run the task in every workspace through Turbo.

## CI

The packages gate (`.github/workflows/reusable-verify-packages.yml`) builds, type-checks and runs `test:coverage` for
`packages/*` and `internal/*` only; `apps/*` tests run through the root scripts and `pnpm verify`, not in CI.

## Adding a test

1. Pick the category.
2. Put the file at `tests/<category>/<mirrored path>.test.ts`.
3. Run `pnpm --filter <pkg> test:<category>`, then `pnpm verify` before pushing.
