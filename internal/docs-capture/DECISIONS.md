# Decisions — `@internal/docs-capture`

## Charter

**Problem.** A docs page that shows what a program prints needs that text, and text kept by hand drifts from the program
the moment either changes. The [docs sites architecture](../../docs/proposals/docs-sites-architecture.md) asks for
generated content to reach a site only through the generator that owns it.

**Goals.**

- One command, `pnpm docs:capture`, that runs every generator whose output is committed and writes that output beside
  its source.
- A `--check` mode that writes nothing and fails on output that is missing, stale, orphaned or different between two
  runs, run by `pnpm check`.
- The one reader a docs site uses for captured output, so the file layout has one owner.

**Non-goals.**

- Normalising output after a run: a program that prints something new on every run is fixed in its source.
- Rendering: the shell owns how captured output looks.
- Publishing to npm.

## Every target runs twice before anything is written

**Status:** Accepted

**Context.** A capture that matched once can still differ on the next run, and a `--check` that compares one run with
the committed file would then fail at random in CI.

**Decision.** Each target produces its files twice, concurrently, and a file that differs between the two runs is
reported as nondeterministic and never written, in either mode. A file the target no longer produces is removed, or
reported under `--check`.

**Consequences.** Every capture costs two runs. A source that races timers or reads the clock fails the first time it is
captured rather than later in CI.

## A generator is a capture target

**Status:** Accepted

**Context.** The cli command reference and the typescript-config preset reference are generated and committed the same
way as example output, and each needs its own way to produce files.

**Decision.** `CaptureTarget` is a name, a `produce` function that returns files with their repository paths and
contents, and an `existing` function that lists the files it owns on disk. `CAPTURE_TARGETS` lists them. `nodeExamples`
is the first: it runs each numbered example's `main.ts` under the `source` condition with colour off, through one file
descriptor for stdout and stderr, and writes `output.txt` beside it.

**Consequences.** A new reference is one more target in `src/targets.ts`; the runner, the check and the report stay as
they are. Examples run against workspace source, so capturing needs no build.

## The check is never cached

**Status:** Accepted; where the reason is kept is superseded by
[The cache exemption is explained beside its task](#the-cache-exemption-is-explained-beside-its-task)

**Context.** `docs-capture:check` runs examples from across the repository, and their output depends on the packages
they import, so no input list of the task's own could be complete. The root `turbo.json` is read as plain JSON by other
tests, so the reason cannot live there as a comment.

**Decision.** The root `turbo.json` sets `cache: false` on `docs-capture:check`.

**Consequences.** Every `pnpm check` reruns every example, twice.

## The cache exemption is explained beside its task

**Status:** Accepted

**Context.** The root Turbo config is `turbo.jsonc`, which Turbo reads with comments, and no code in the repository
parses it as plain JSON. A reader who meets `cache: false` there should not have to know this file exists to learn why.

**Decision.** The root `turbo.jsonc` sets `cache: false` on `docs-capture:check`, with a comment beside it linking to
[The check is never cached](#the-check-is-never-cached).

**Consequences.** Every `pnpm check` still reruns every example, twice. The reason stays here; the config only points to
it.
