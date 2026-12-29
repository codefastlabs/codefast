# Testing taxonomy

Every test in `packages/*` and `internal/*` lives under exactly one of four category directories. Each
`vitest.config.ts` includes only `tests/{unit,integration,e2e,types}/**/*.test.ts` (plus `.test.tsx` in React packages),
so a test anywhere else — under `src/`, directly under `tests/`, in another directory, or named `*.spec.*` — is never
run, and nothing reports it. Placement is the only guard.

## Categories

| Category        | Folder                 | What goes here                                                                                               | Environment      |
| --------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------- |
| **Unit**        | `tests/unit/**`        | Fast, isolated tests of one module, function or component. Mocks allowed. Most tests live here.              | `node` / `jsdom` |
| **Integration** | `tests/integration/**` | Several modules wired together in one process, with in-memory or temp I/O. No subprocesses, no real network. | `node` / `jsdom` |
| **E2E**         | `tests/e2e/**`         | Subprocesses, the built CLI binary or `dist`, a real browser, real network and cross-process behaviour.      | `node`           |
| **Type**        | `tests/types/**`       | Static tests with `expectTypeOf` that pin the public type surface; any runtime assertion is incidental.      | `node`           |

E2E is Vitest on Node, driving subprocesses and built binaries. The tests of `internal/site-check` also drive the
installed Google Chrome, through `playwright-core`. No package tests in Vitest's browser mode; what only a browser shows
of a component is met on its page, by [the check of the sites](#ci).

## Placement and naming

- Mirror the `src/` path inside the category: `src/utils/dom.ts` → `tests/unit/utils/dom.test.ts`.
- A test of a multi-module flow takes a flow name instead (`tests/integration/decorators.test.ts`), with no
  `.integration.` or `.e2e.` infix — the directory carries the category.
- Helpers and fixtures live under a category, in `tests/<category>/support/**` or `tests/<category>/fixtures/**`, and
  never match `*.test.*`. A helper shared by more than one category lives in `tests/support/**`
  (`internal/docs-capture`, `internal/docs-content`); there is no top-level `tests/fixtures/`.
- Production code is imported through `#…` subpath imports, helpers through `#tests/…`.

## Scripts

Every package with a `vitest.config.ts` has `test`, `test:unit`, `test:coverage` and `test:watch`, and a
`test:<category>` script only for a category it has tests in (`test:type` runs `tests/types/**`). A category run that
finds no test fails rather than passing: there is no `passWithNoTests`, so a green run always ran something.

```sh
pnpm --filter <pkg> test               # every category
pnpm --filter <pkg> test:unit          # tests/unit/**
pnpm --filter <pkg> test:integration   # tests/integration/**, where the package has it
pnpm --filter <pkg> test:e2e           # tests/e2e/**, where the package has it
pnpm --filter <pkg> test:type          # tests/types/**, where the package has it
pnpm --filter <pkg> test:coverage      # coverage
pnpm --filter <pkg> test:watch         # interactive watch
```

The root scripts of the same names (`pnpm test`, `pnpm test:unit`, …) run the task through Turbo in every workspace that
declares it.

## The cache

Turbo replays a package's last green run until a file of the package changes, or one that a package it depends on builds
from. A test that reads any other file, such as another package's pages or a document at the root, stays green after a
change to that file breaks it, and fails later on a pull request that did not cause it.

- A test that needs a workspace makes a temporary one.
- A package whose tests must read this repository names the files in the `inputs` of its test tasks, in its own
  `turbo.jsonc`, as `internal/docs-content` does.
- Where no list can be complete, it sets `cache: false` on those tasks, as `internal/docs-shell` does. Its `test:unit`
  still names what it can, because the pre-push hook goes by the `inputs` to run the unit tests a change affects.

## Time

- A test that waits for a delay or a limit in the code runs on a virtual clock: `vi.useFakeTimers()`, then
  `vi.advanceTimersByTimeAsync()`. The wait costs nothing, and a busy machine does not change how it ends.
- A test that works, such as one that reads a whole site or starts a program, gets no shorter that way. It sets a limit
  of its own with `it(name, { timeout }, …)`, because on a loaded CI runner it can pass the 5 seconds that Vitest gives
  it.
- A test of the order in which a browser does things keeps the real clock. On a virtual one, a timer never comes between
  two other tasks.

## What a test prints

Vitest hides what a passing test prints, and there React, the libraries and jsdom say what went wrong while the test
went on. So in `packages/ui` and `internal/docs-shell`, a test that prints an error or a warning fails, by their
`vitest.setup.ts`.

- React says that an update was not wrapped in `act`: the test may look before the change is drawn. Do in `act` what
  causes the change, and await it where the change comes in a moment.
- A test that expects such a report puts a mock in the place of the method:
  `vi.spyOn(console, "error").mockImplementation(() => {})`.

## CI

The packages gate (`.github/workflows/reusable-verify-packages.yml`) builds `packages/*` and `internal/*`, runs their
`test:coverage`, and type-checks every workspace. The tests of `apps/*` run through the root scripts and `pnpm verify`,
not in CI.

The pages of the sites are checked twice before the merge:

- A test of `internal/docs-shell`
  [compiles every page](internal/docs-shell/DECISIONS.md#every-page-is-checked-before-the-merge), and takes seconds.
- The "Site Check" jobs of `.github/workflows/ci.yml` build the sites that a pull request reaches and
  [open every page of them in Chrome](internal/site-check/DECISIONS.md#every-page-is-opened-before-the-merge), at ten
  widths, in light and dark. They fail for text that is too faint, a page that scrolls sideways, a link that misses its
  heading, a focus that does not show and the like: a rule for each is in `internal/site-check/src/in-page`. They judge
  no design, and open no menu or dialog.

`pnpm --filter @apps/<site> site-check /a/page` does the same here for the pages it names, or for every page of the
site.

## Adding a test

1. Pick the category.
2. Put the file at `tests/<category>/<mirrored path>.test.ts`. The first test of a category in a package also adds its
   `test:<category>` script, copied from a package that has one.
3. Run `pnpm --filter <pkg> test:<category>`, then `pnpm verify` before pushing.
