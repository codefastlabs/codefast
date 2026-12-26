# Decisions — `@codefast/cli`

## Charter

**Problem.** A monorepo's conventions — the exports a package publishes, what its tarball ships, the `@since` on its
API, the rules its source and docs follow — hold only while a machine checks them; a gate that needs judgment to read,
or that only a person can fix, is ignored under time pressure.

**Goals.**

- Generate each package's `package.json#exports` from its built `dist/`, and fail CI when they drift.
- Slim each published package at publish time to what a consumer's `tsc` and Node read.
- Stamp `@since` on exported declarations at release, so published APIs carry the version that introduced them.
- Hold source and documentation conventions as audits that report a `file:line` and fail the build, with the mechanical
  fixes one `--fix` away.
- Run in any pnpm workspace or single package, not only the codefast monorepo.

**Non-goals.**

- Type-checking: the CLI reads syntax; only `audit:props` asks the type server.
- Hardcoding one project's policy: an audit that holds a policy reads it from the config.

## Commands are named `namespace:action`

**Status:** Accepted

**Context.** A command name has to say what it acts on, so a reader can tell from the name alone what it changes.

**Decision.** Every command is named as Laravel's Artisan names one: the thing it acts on, a colon, and what it does to
it — `exports:generate`, `publish:prepare`, `since:stamp`, `audit:links`. A namespace with an obvious whole-run action
keeps a bare command for it: `audit` runs every `audit:<name>`. A config section and a source directory are named for
the namespace. An audit that serves one library or tool carries its name (`audit:di-display-names`) and reads only what
uses it; an audit that holds a policy reads the policy from the config (`audit:imports` has no rules of its own).

**Consequences.** `codefast --help`, sorted, groups the commands by what they act on, and a new command's name follows
from the rule. A name never claims more than the command does.

## One command model

**Status:** Accepted

**Context.** Root resolution, config loading, target parsing, `--json` output, error reporting, writing and exit codes
are the same job in every command, and a copy per command drifts.

**Decision.** A command is a `CommandSpec` and the rest is written once in `core/command.ts`, as
[ARCHITECTURE describes](./ARCHITECTURE.md#one-command-model). Diagnostics go to stderr, so stdout carries only the
report. A writer compares what it would write with what is on disk and writes only on a difference, so its outcome is
`changed` or `unchanged`, and a dry run reports the same outcome without writing.

**Consequences.** Two commands cannot drift apart on anything the pipeline owns. A writing command's report is the list
of files it changed, which is what the `afterWrite` hook receives, so a formatter hook never touches a file nobody
edited. Every command reports once its run returns; nothing streams progress.

## A drift check is the command's own verdict

**Status:** Accepted

**Context.** A dry run describes drift but passes, so a CI gate on stale exports would otherwise live in shell around
the CLI.

**Decision.** `exports:generate --check` writes nothing and fails when any package would change. A spec's `verdict`
receives the run's flags beside the report, so a flag decides what fails without the report carrying it.

**Consequences.** CI gates on the command alone, and a dry run stays the preview that passes. `since:stamp` takes no
`--check`: an unstamped declaration is the normal state between releases, not drift.

## The config lives at the project root, once

**Status:** Accepted

**Context.** Which config applies must never be a guess.

**Decision.** The config is the one `codefast.config.{ts,mts,js,mjs,cjs,json}` at the project root, loaded once per run
through jiti; two of them is an error, not a ranking. A per-package section (`exports`, `since`) is a record keyed by
package name or glob, `false` skipping the package; the exact name wins over a glob.

**Consequences.** Skipping a package is spelled the same in every section, and a typo fails the strict schema.

## Plain functions, not Explicit Architecture

**Status:** Accepted

**Context.** Each command is a short pipeline: read files, run a pure transformation, print or write the result. A port,
an adapter and a DI token per use case would outnumber the code they connect, and a container would resolve at runtime
what a function call checks at compile time.

**Decision.** Behaviour is wired with plain functions: a spec's `run` and `present` are functions, and domain modules
export pure functions. There is no container, no module registry, no token. An interface is introduced only when two
implementations exist, or a test needs a double that a real temp path or `vi.spyOn` cannot provide.

**Consequences.** Dependencies are visible as imports and checked by `tsc`. Swapping an implementation in a test means a
real path or a spy on `logger`, not a bound mock — accepted, because every infrastructure call here is cheap to exercise
for real. This is the case the `@codefast/di` explicit-architecture examples cite: a CLI of this size does not earn the
pattern.

## `Result<T, AppError>` for recoverable failures

**Status:** Accepted

**Context.** A CLI's failures are mostly expected — a missing config, an unparsable file, a path outside the workspace —
and throwing for them loses the code the exit code depends on.

**Decision.** Fallible operations return `Result<T, AppError>`. `AppError` is a plain object with a code, not an `Error`
subclass. The command pipeline is the one boundary that turns an `err` into a `[CODE] message` line or the `error` of
the `--json` document; it also catches a throw no run anticipated and reports it as an `UNEXPECTED` error.

**Consequences.** Runs never touch `process.exitCode`; only the pipeline does, and every command reports a failure the
same way.

## Parse TypeScript with `oxc-parser`

**Status:** Accepted

**Context.** `since:stamp` and several audits read TypeScript source, and `since:stamp` rewrites it. The repo builds
with native TypeScript 7, so the classic compiler API would be the only reason to install the classic `typescript`
runtime.

**Decision.** AST work uses `oxc-parser`, and edits are applied as text ranges rather than by printing a transformed
AST, so untouched code keeps its formatting byte for byte.

**Consequences.** Nothing in the repository depends on the classic `typescript` runtime. The CLI reads syntax only;
`audit:props`, which must judge types, asks the type server instead.

## Audits are mechanical

**Status:** Accepted

**Context.** A gate that needs judgment to interpret, or that can only be fixed by hand, is ignored under time pressure.

**Decision.** Every audit is a scan that returns findings at a `file:line` with a one-line reason; the allowlist, the
verdict, the presenter and the full run are shared. Every audit takes the same config section — `false`, or
`{ target, allowlist }` — and `--fix`, which applies whatever mechanical fix its findings carry. A finding about a
manifest points at the `package.json` line it concerns. Allowlists live in the config, never in the audited files.

**Consequences.** Adding an audit is writing a detector, and a script reads every audit from one shape. A new rule ships
with a precise detector or not at all.

## The docs and links audits read MDX

**Status:** Accepted

**Context.** A package's site pages are MDX, so history, figures and dead links in them passed the audits that catch the
same faults in markdown.

**Decision.** `audit:docs`, `audit:links` and `audit:di-display-names` read `.mdx` files beside `.md`. In MDX a tag's
attribute is copy the page shows, so the prose rules read it, and the directive that keeps a line is an expression
comment. A link that starts with `/` is a URL of the site the page is built for: the audit leaves it to that site's
build, which knows its pages.

**Consequences.** A project that already runs the audits can get findings in its MDX. An allowlist entry or the
directive accepts one, as in markdown.

## `@since` versions are an audit of their own

**Status:** Accepted

**Context.** `since:stamp` never corrects a tag already there, so a hand-written `@since` — most often the upcoming
version, typed ahead of the release — stays wrong for good.

**Decision.** `audit:since-versions` judges every `@since` against the `version` its owning workspace package declares,
the manifest `since:stamp` stamps from. A tag naming no version, or a version newer than the package's own, is a
finding. `audit:comments` keeps the comment form, `@since` position included.

**Consequences.** The slip is a red build rather than a checklist item. A hand-written tag naming the current version
reads like one the last release stamped, and only the release history tells them apart, so the audit leaves it alone.

## `audit:props` judges by type, through the type server

**Status:** Accepted

**Context.** Whether `A & B & { … }` could be an interface depends on what each part resolves to: an interface cannot
extend a union or a type parameter (TS2312). Syntax cannot tell `ComponentProps<"div">` from
`ComponentProps<typeof DayPicker>`, and a name list for the second kind would rot the first time a primitive changed.

**Decision.** `oxc-parser` finds the candidates and the native TypeScript type server classifies each part: an object
(or an intersection of objects) can be extended; a union, a type parameter, a mapped type over one, or anything that is
not an object keeps the `&`. A part that does not resolve is reported, never passed.

**Consequences.** The audit needs no allowlist for the forms that must stay a `type`, and it follows a dependency whose
props become a union. The type server starts only for a file that holds a candidate, and needs `typescript` and a
`tsconfig.json` over the scanned files.

## `audit:props` finds the handler or the `ref` a spread loses

**Status:** Accepted

**Context.** A component that sets `onClick` on an element and then spreads its props loses its own handler as soon as a
caller passes one; with the spread first, it loses the caller's. The compiler says nothing, and a test finds it only
where someone thought of it. Syntax cannot tell whether a caller can pass one at all: `Omit` in the props type may have
left it out.

**Decision.** In each module-level component of a `.tsx` file, `oxc-parser` finds an `on…` attribute or a `ref` on an
element that also spreads the component's own props. One that the component took out of the props is no candidate, nor
is one it sets last and reads off the props by name, since it composes the two by hand. The type server then says
whether the spread can hold the prop. One member of a union is enough, and a prop typed `never` is there to forbid it. A
spread whose type does not resolve is reported, never passed.

**Consequences.** The fix is to take the prop out and compose the two, or to leave it out of the props type. Every other
attribute is left alone, since a caller is meant to replace it. The audit does not follow a spread of any other object,
or a component that calls the caller's handler and then goes on whatever the handler decided.

## Exit `1` for a failing result, `2` for a run that could not happen

**Status:** Accepted

**Context.** A CI job must tell code that needs fixing from a tool or invocation that does.

**Decision.** `1` means the run finished and its result fails — findings, an errored package, a failed hook. `2` means
the run could not do its job: every `AppError`, and every usage error Commander raises, which `runCli` catches through
`exitOverride` on the whole command tree. A full `audit` run ranks `2` above `1`.

**Consequences.** A script reads the class of failure from the code alone. `bin.ts` sets `process.exitCode` rather than
calling `process.exit`, which would end the process before a piped stdout drains.

## License

Released under the [MIT License](./LICENSE).
