# Decisions — `@internal/docs-capture`

## Charter

**Problem.** A docs page that shows what a program prints needs that text, and text kept by hand drifts from the program
the moment either changes. The [docs sites architecture](../../docs/proposals/docs-sites-architecture.md) asks for
generated content to reach a site only through the generator that owns it.

**Goals.**

- One command, `pnpm docs:capture`, that runs every generator whose output is committed and writes that output beside
  its source.
- A `--check` mode that writes nothing and fails on output that is missing, stale, orphaned or different between two
  runs, run by `pnpm check` and by CI.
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

## The cli reference runs in memory on a fixed clock

**Status:** Accepted

**Context.** The cli site shows each command's usage and options and a run of it. Its `--json` report names the
project's absolute root and every report prints how long the run took, so a capture over files on disk differs between
machines and between runs.

**Decision.** Two targets write `packages/cli/docs/`. `cli-commands` writes `commands.json` from `describeCommands()`,
each command with the file its spec lives in. `cli-captures` reads `captures/runs.json`, a sample project's files and
the command lines to run, and runs each through `runCli` in one child process, with the project in memory at its fixed
root and a clock that never moves, writing the exit code and everything printed beside the list.

**Consequences.** A capture needs no build and writes nothing to disk. A command that reaches past the CLI's filesystem
(git, the type checker) reports what it finds in memory, which the capture shows as it is.

## The preset reference is read from the JSON and from tsc

**Status:** Accepted

**Context.** The typescript-config site lists what each preset sets and shows which code type-checks under it. A list
kept by hand drifts from the preset files, and a diagnostic written from memory drifts from the compiler. `tsc` reports
some diagnostics, such as a missing global type, with no position, so one program holding every sample line cannot say
which line caused them.

**Decision.** Two targets write `packages/typescript-config/docs/`. `tsconfig-presets` writes `presets.json` from the
files the package exports: what each one sets, and every option after `extends` with the file that decides it. A file
named `<preset>-build.json` is that preset's build overlay. `tsconfig-diagnostics` reads `captures/sample.json` and
type-checks each of its lines as a program of its own, against each preset, with and without `types: ["node"]`. The
compiler and the Node and React types are this package's own dependencies.

**Consequences.** A new preset is captured once `package.json#exports` lists it, and must carry a `display`. A
TypeScript upgrade that rewords a diagnostic makes the check fail until it is captured again.

## A home's demo shows answers captured from its file

**Status:** Accepted

**Context.** The "DiHome" board lets a reader ask a container which binding a service gets and whether its graph is safe
to serve. Running it in the page would ship decorated classes and a container to every visitor of the home for a fixed
set of answers, and answers written into the demo by hand would drift from the library.

**Decision.** `nodeScript` runs one script as `nodeExamples` runs an example and writes what it prints to one file. The
`di-ask-why` target runs `packages/di/docs/demos/ask-why.ts`, which asks each question once per choice and prints the
answers as JSON to `docs/captures/ask-why.json`. The demo shows the bindings from that file's regions and the answers
from the capture.

**Consequences.** A change to `explain()`, `validate()` or an error message that alters an answer fails the check until
it is captured again. The words around an answer are the demo's own, and are reread when a capture changes.

## A site reads captured data through this package

**Status:** Accepted

**Context.** The shell declared the shapes of the command and preset references by hand, read the files with readers of
its own and cast what it parsed. The names of the files stood in both packages. Nothing compared the two sides, so a
field that one side renamed would have reached a page as `undefined`.

**Decision.** `src/model.ts` holds the shapes of what a site reads. It imports nothing, so a site type-checks it without
the cli's source or Node's types. `src/reference-files.ts` holds the names of the files and the readers, and the
generators write by the same names. Where the model repeats a type of another package, as a command repeats the cli's, a
test in `tests/types/` compares the two both ways.

**Consequences.** A field renamed in the cli, in a generator or in the model fails a type check. A reader also returns
the files it read, which a dev server watches. A site rebuilds after a change to the cli, as before, since
`docs-content` depended on this package already.

## A page shows the text that the compiler was given

**Status:** Accepted

**Context.** The "DiHome" board lets a visitor change what a service's dependency list names and read what the compiler
says. Two of the three files must not compile, so they cannot stand in the package as files of their own, and an error
written into the demo by hand would drift from the compiler and from the lines on the page.

**Decision.** `compilerAnswers` type-checks each region of one file as a file of its own, with the package's options,
and writes what `tsc` printed. `di-ask-compiler` does so for `packages/di/docs/demos/checkout-service.ts`, where
`@ts-expect-error` stands outside the region it is for. The regions are read by `src/regions.ts` here, which
`docs-content` takes its excerpts from too, so that the text on the page and the text that was checked are one.

**Consequences.** The line an error names is the line on the page. An upgrade of TypeScript fails the check until the
answers are captured again, and then the words beside each answer are reread.
