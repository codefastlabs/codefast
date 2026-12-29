# @codefast/cli

CLI for TypeScript packages: generates `exports`, slims the tarball at publish, stamps `@since` and audits conventions.

[![npm version](https://img.shields.io/npm/v/@codefast/cli)](https://www.npmjs.com/package/@codefast/cli)
[![license](https://img.shields.io/npm/l/@codefast/cli)](./LICENSE)

**Documentation:** [cli.codefastlabs.com](https://cli.codefastlabs.com) —
[your first run](https://cli.codefastlabs.com/guides/tutorials/first-run), [guides](https://cli.codefastlabs.com/guides)
and [every command and flag](https://cli.codefastlabs.com/commands).

`codefast` works in a **pnpm workspace** or a **single package**. It writes `package.json#exports` from a package's
built `dist/`, prepares the npm tarball, and has a repo's rules fail a build instead of a review
([why it exists](./DECISIONS.md#charter)).

Nothing here is codefast-only. A few audits encode an opinionated house style (called out below) that you can adopt,
turn off, or narrow with an allowlist.

## One command model

Commands are named `namespace:action`, as Laravel's Artisan names them — the thing a command acts on, then what it does
to it — and every command behaves the same way:

- **One argument.** Every command takes an optional `[target]`: a file or directory inside the project root, resolved
  against the working directory. With none, a command uses the target its config section names, else the project root. A
  command that acts on packages reaches every package under the target, or the one package holding it.
- **The same options.** `--json` prints [one JSON document](#json-output) on stdout instead of the human report;
  `-v, --verbose` adds the stack trace behind an unexpected failure. A command that writes takes `--dry-run`; an audit
  takes `--fix`; `exports:generate` also takes `--check`, and `audit:docs` takes `--base <ref>`.
- **The same report.** Something a person must look at is a finding at `file:line`, printed as `line: text → message`
  under its file. What a writing command did to a package is one row — `✎` changed, `✓` unchanged, `○` skipped, `✗`
  failed. Every command ends with one summary line, and [exits](#exit-codes) `0`, `1` or `2`.

## Requirements

- **Node.js** at the floor `engines.node` declares in [`package.json`](./package.json); the CLI is published as ESM.
- **TypeScript**, the optional peer in `package.json`, to type-check a config written with `defineConfig`, and for
  `audit:props`, the one command that loads `typescript`.
- **A project root — workspace or single package.** The nearest `pnpm-workspace.yaml` above the working directory marks
  a **workspace**, whose packages are the ones it lists; with no workspace file, the nearest `package.json` marks a
  **single package**, which is the whole scope. pnpm is not needed to _run_ the CLI — npm, npx or plain `node` are fine.

## Install

```bash
pnpm add -D @codefast/cli
pnpm exec codefast
```

Or run it once without installing, with `pnpm dlx @codefast/cli` or `npx @codefast/cli`. While the package is on `0.x`,
breaking changes ship as minor versions. The default caret range stays inside the minor you install, so none arrives
unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Commands

Run bare, `codefast` lists its commands; `--help` on any command shows its usage, and `codefast --version` prints the
installed version.

| Command                  | What it does                                                               | Writes?                      |
| ------------------------ | -------------------------------------------------------------------------- | ---------------------------- |
| `exports:generate`       | Write each package's `package.json#exports` from its built `dist/`         | yes (`--dry-run`, `--check`) |
| `publish:prepare`        | Strip the development surface from published packages right before publish | yes (`--dry-run`)            |
| `since:stamp`            | Stamp `@since <version>` on exported declarations that lack one            | yes (`--dry-run`)            |
| `audit`                  | Run every audit and report each under its name                             | `--fix` only                 |
| `audit:links`            | Markdown links pointing at a missing path or anchor                        | no                           |
| `audit:tailwind-rtl`     | Physical-direction Tailwind classes that should be logical                 | no                           |
| `audit:imports`          | Import forms the config's import rules ban                                 | no                           |
| `audit:assertions`       | Double type assertions through `unknown` / `any`, tests included           | no                           |
| `audit:di-display-names` | `@codefast/di` names breaking the `namespace:Name` convention              | no                           |
| `audit:props`            | Props types an interface could express; a handler or `ref` a spread loses  | no                           |
| `audit:publish`          | What would break a consumer's install of a published package               | no                           |
| `audit:engines`          | Node floors (`engines.node`) that do not hold                              | no                           |
| `audit:layers`           | Value imports that point up a package's configured layers                  | no                           |
| `audit:comments`         | Doc-comment conventions; `--fix` repairs section dividers                  | `--fix` only                 |
| `audit:since-versions`   | `@since` tags naming no version, or one newer than the package's own       | no                           |
| `audit:docs`             | Docs rules: history, figures, `§` refs, caps, statuses, growth budget      | no                           |

An audit that serves one library or tool names it — `audit:di-display-names` reads only the code and docs that use
`@codefast/di`, `audit:tailwind-rtl` only Tailwind classes — and an audit that holds a policy reads it from the config:
`audit:imports` bans exactly the import forms `audit.imports.rules` declares, and nothing when it declares none. The
rest are general-purpose, apart from the comment grammar `audit:comments` holds; turn any audit off with
`audit: { comments: false }`.

The global `--no-color` flag comes before the command name — `codefast --no-color exports:generate`. Color is also off
when stdout is not a terminal or `NO_COLOR` is set, and `FORCE_COLOR` turns it back on.

## `exports:generate`

Scans each package's built `dist/` and writes its `package.json#exports` map, plus `main`, `module` and `types` mirrored
from the root export and a `files` entry for `dist`. It writes a manifest only when its content changes, so a run
reports each package as changed or unchanged; a package with no `dist/` is skipped, so **build first**.

```bash
codefast exports:generate                  # every package
codefast exports:generate packages/ui      # one package
codefast exports:generate --dry-run        # report what would change, write nothing
codefast exports:generate --check          # write nothing, and exit 1 when any package would change
```

`--check` is the CI gate: a module added, moved or renamed without a rerun fails the run before it changes the published
surface.

### Per-package `exports` configuration

The `exports` section is a record keyed by package name or glob — the exact name wins over a glob. Set a package to
`false` to skip it; a package nothing names uses the defaults. For a package you do configure, these keys apply:

- **`source`** (`boolean | string`, default `true`) — emit a `source` condition pointing at the original `.ts`, so a
  consumer that enables `source` resolves your `src/`. A string sets the root export's source path explicitly.
- **`types`** (`boolean`, default `true`) — emit `types` when a matching `.d.ts` exists.
- **`import`** (`boolean`, default `true`) — emit the `import` condition.
- **`preserve`** (`boolean`) — keep the existing `exports` map as written and only fill in missing `source` / `types` /
  `import` conditions; no `dist/` scan runs, so the public surface stays exactly what you declared.
- **`strip`** (`string`) — a `dist/` path prefix to flatten out of the specifiers, so `./components/button` publishes as
  `./button`.
- **`exclude`** (`string[]`) — specifiers to leave out, matched after `strip`; a trailing `/*` excludes a subtree. The
  root export and `./package.json` are never excluded.
- **`exports`** (`Record<string, string>`) — extra or overriding entries the `dist/` scan does not produce.
- **`css`** (`boolean | { enabled?, forceExportFiles?, customExports? }`) — how CSS files in `dist/` become exports.

## `publish:prepare`

Slims each published package down to what a consumer's `tsc` and Node read, so the tarball ships `dist` and any `src`
subtree an export still points into. It removes the development lane `exports:generate` writes: the rest of `src` in
`files`, every `source` condition in `exports`/`imports`, every `imports` entry left pointing outside `files`, every
script that is not an install or publish lifecycle hook, `devDependencies`, and the `dist` source maps with their
dangling `sourceMappingURL` directives. Private packages are skipped.

Run it on an ephemeral CI checkout right before `changeset publish`; its result is **never committed**. It refuses to
write over uncommitted tracked changes unless `--force` is given; `--dry-run` writes nothing, so it is exempt.

```bash
codefast publish:prepare                   # every published package
codefast publish:prepare packages/ui       # one package
codefast publish:prepare --dry-run         # report what would be dropped
```

## `since:stamp`

Adds `@since <version>` to the doc comments of exported declarations that lack one, creating the doc block when there is
none, in each package's `src` (or the package itself when it has none). The version is the package's own, and each
overload signature is stamped, because the `.d.ts` keeps every overload's doc block. Run it at release time and never
hand-write `@since`; `audit:since-versions` reports a tag no release can have stamped.

A declaration with no doc block and a `//` comment on the line above it is reported as a finding instead, since a block
written there would stack under a note or split a directive from its code; the file is left as it is and the run fails.

```bash
codefast since:stamp                       # every package
codefast since:stamp packages/ui/src       # one directory or file
codefast since:stamp --dry-run             # report what would be stamped
```

The `since` section is a record keyed by package name or glob, `false` skipping the packages it matches:
`since: { "@apps/*": false }`.

## `audit`

Every audit reports findings at `file:line`, exits `1` while any remain — so it gates CI with no extra glue — and takes
the same config section:

- `audit.<name>: false` turns the audit off in a full `audit` run;
- `audit.<name>.target` is the target it scans when the command line names none;
- `audit.<name>.allowlist` accepts findings: each entry is a finding's text as written, accepted everywhere, or
  `path:text` for one file.

The section key is the audit's name in camelCase (`audit.diDisplayNames`). Every audit takes `--fix`, which applies the
mechanical fixes its findings carry — `audit:comments` repairs section dividers.

Run bare, `codefast audit` runs every audit and reports each under its name, so one CI step shows every failing audit
rather than only the first; a `[target]` there is the target of every audit. It exits `2` when an audit could not run,
`1` when any reported findings.

```bash
codefast audit                             # every audit, one report
codefast audit packages/di                 # every audit over one package
codefast audit --json                      # one document, each audit under result.audits
```

### `audit:links`

_General-purpose._ Markdown cross-references that point at nothing: a relative path that does not exist, an in-document
anchor with no matching heading or `<a id>`, and an anchor into another document that the target does not offer — the
case a browser fails silently by scrolling to the top. External URLs are not checked, and links inside fenced code are
examples, not references. A finding's text is the link target as written.

### `audit:tailwind-rtl`

Physical-direction Tailwind classes (`ml-*`, `left-*`, `text-left`) that should use a logical equivalent (`ms-*`,
`start-*`, `text-start`) or an `rtl:` companion (`translate-x`, a slide from one side, resize cursors). A finding's text
is the class token.

### `audit:imports`

The import policy a project declares, over `.ts`/`.tsx` files. Each rule under `audit.imports.rules` names a `module`,
the forms of importing it that it bans — `namespace` (`import * as x`), `default` (`import x`), `named:<name>`
(`import { name }`) — the `scope` globs it holds in (every file when omitted), an optional `umdGlobal` whose implicit
`<name>.*` type reference it flags where nothing imports that name (the reference `tsc` accepts silently through a UMD
`export as namespace`), and the `message` a finding carries. With no rules, the audit reads nothing. A finding's text is
the offending source text. The codefast monorepo's React and Zod rules in
[`codefast.config.js`](../../codefast.config.js) are a worked example.

### `audit:assertions`

Every double type assertion through `unknown` or `any`, tests included — `x as unknown as T`, `(x as unknown) as T`,
`<T><unknown>x` and the `any` spellings. The pair tells the compiler two types are unrelated and silences it anyway; no
oxlint rule targets it. Make the types agree, narrow with a type guard, or — where the erasure is the point — keep it
with a directive that states why, on its line or the line above:

```ts
// codefast-allow-double-assertion: the host stores each plugin's config untyped; the plugin owns its shape
const config = host.configFor(plugin.id) as unknown as PluginConfig;
```

A directive with no reason, or one that keeps no assertion, is itself reported, so a kept assertion cannot outlive its
cause.

### `audit:di-display-names`

The `@codefast/di` display-name convention for every string a `token()`, `tag()` or module factory takes: a name is
spelled like the TS symbol it stands for, under its owner's namespace — `namespace:Name`. A token or module name is
PascalCase, a tag key camelCase. It reads only what uses `@codefast/di` — the package itself, code that imports it, and
markdown that names it — so another library's `token()` is never mistaken for one. It scans TypeScript and markdown
alike, since a doc sample is what a reader copies, and skips `tests/`, `benchmarks/`, `.changeset/` and `CHANGELOG.md`.

### `audit:props`

Two faults in a component's props that only their types can tell.

Every `*Props` type alias joined with `&` that an interface could express — at the alias's top level or passed to the
type it wraps — and every module-level component in a `.tsx` file whose first parameter is annotated inline with one. An
interface checks its members against every base where it is declared; `&` intersects them silently and a narrowed prop
fails only at a call site.

Every handler (`on…`) or `ref` that a component sets on an element beside a spread of its own props, when a caller can
pass one too: the later of the two replaces the other, and nothing says so. Take it out of the props and compose the
two, or leave it out of the props type with `Omit`.

```tsx
function Rail({ className, ...props }: ComponentProps<"button">) {
  return <button className={cn("rail", className)} onClick={toggle} {...props} />; // a caller's onClick replaces toggle
}
```

The audit asks the native TypeScript type server what each part of an `&` resolves to, and keeps the `&` when one is a
union, a type parameter or a mapped type over one, or no object at all; and whether the spread can hold the handler. A
type that does not resolve is reported — on a workspace whose packages consume each other's `dist/`, build first. It
needs `typescript` resolvable from the target and a `tsconfig.json` that includes each file.

### `audit:publish`

What would break a consumer's install of a published package, while it can still be fixed:

- a `#/`-prefixed internal import, which Node's ESM resolver rejects before 24.14 while every in-repo runner accepts it;
- an `exports`/`imports` target the slimmed manifest does not ship, found by applying the same slim as
  `publish:prepare`, reported at its `package.json` line;
- a shipped stylesheet whose Tailwind `@source` paths reach none of the files the tarball ships, so the consumer's
  Tailwind registers no class names and the components render unstyled.

It reads the built output, so run it after the build; a `files` entry missing on disk is named in the finding. Private
packages are skipped.

### `audit:engines`

_General-purpose._ Each package's Node floor — its `engines.node` — against what actually runs on it, reported at the
`package.json` it concerns:

- a published package that declares no floor, one not written `>=X.Y.Z`, or one that differs from the highest floor any
  published package declares, since they ship as a set;
- a release the floor claims that a dependency's `engines.node` leaves out: a runtime dependency must admit every
  release from the floor up (odd majors below the `.node-version` release aside), a dev dependency the floor and the
  `.node-version` release. A dependency outside the workspace is read from `node_modules`, so run the audit after the
  install;
- an `@types/node` the lockfile resolves on another major than the floor, or on a newer minor.

The workspace root's own `engines.node` is the contributors' floor: every dependency any package installs must admit it,
and each gap is reported once per dependency range. `--json` also lists every floor, with its package directory, under
`result.floors`.

### `audit:layers`

_General-purpose._ Holds a package's `src/` to the layering its architecture states. You list the layers bottom to top,
each naming the families directly under the root — a directory, or a lone module (`errors.ts`) — and the audit reports
every value import or re-export that points up the list, plus every module no layer places. Type-only imports couple
nothing, so they may point anywhere; a dynamic `import()` counts as a value import. The config is
`audit.layers.packages`, keyed by package name —
`{ "@acme/di": { root: "src", layers: [["core", "errors.ts"], ["engine"], ["index.ts"]] } }`, `root` defaulting to
`src`. A package name the workspace does not hold, a layer entry nested below the root, and a family placed twice are
refused before anything is scanned.

### `audit:comments`

_House style._ Comment conventions in code, stylesheets and ignore files. Section dividers not in the one allowed form
are mechanical, so `--fix` rewrites them in place, before the scan reports what is left. The rest is for a person to
fix: TSDoc grammar errors, JSDoc `{type}` payloads, comments pointing at repo documents, `//` runs stacked above or
splitting off a doc block, `@param` lists that name some parameters but not all, `@param` descriptions without the `-`
separator, `@since` tags out of position, and — on a full-tree scan — `{@link}` targets nothing declares.

### `audit:since-versions`

_General-purpose._ Every `@since` tag no release can have stamped: one naming no version, or a version newer than the
package's own, which `since:stamp` would never correct. Each file is judged against the `version` in its own package's
manifest; a file outside every package, or in one that declares no version, is not judged. Delete the tag and let
`since:stamp` stamp it.

### `audit:docs`

_House style._ Markdown (not `CHANGELOG*`, baselines or fixtures) that restates history, quotes a performance figure or
cites a `§` section number; a `CLAUDE.md` past its line cap; a spec `Rationale` callout; a decision or proposal without
a `**Status:**` line; a changeset past its word cap. Keep one line past the prose checks with
`<!-- codefast-allow-docs: <reason> -->` on it or the line above. `--base <ref>` also fails when derived docs grow past
`audit.docs.growthBudgetLines` since that ref, unless `CODEFAST_DOCS_GROWTH_APPROVED=1`. The caps, the history patterns
and the budget are set under `audit.docs`.

## Configuration

**You do not need a config file.** Every command works with none. To change a default, add one `codefast.config.*` at
the project root — `.ts`, `.mts`, `.js`, `.mjs`, `.cjs` or `.json`; two of them is an error. A JS or TS config is loaded
through [jiti](https://github.com/unjs/jiti), so **only run the CLI in repositories you trust**. The schema is strict:
an unknown key is an error, which catches typos at once.

| Key          | Configures                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `exports`    | `exports:generate`, per package — see [per-package config](#per-package-exports-configuration) |
| `since`      | `since:stamp`: the packages it skips                                                           |
| `audit`      | every audit: `false`, or its `target` and `allowlist`                                          |
| `afterWrite` | a hook every writing command calls with the files it wrote                                     |

Import `defineConfig` (or annotate with `CodefastConfig`) and your editor completes and checks every key:

```ts
// codefast.config.ts
import { execSync } from "node:child_process";

import { defineConfig } from "@codefast/cli";

export default defineConfig({
  exports: {
    "@acme/ui": { strip: "./components/", exports: { "./css/*": "./src/css/*" } },
    "@apps/*": false,
  },
  since: { "@apps/*": false },
  audit: {
    tailwindRtl: { target: "packages/ui/src", allowlist: ["packages/ui/src/sheet.ts:slide-in-from-left-10"] },
    props: false,
  },
  // Called after any command wrote files — exports:generate, publish:prepare, since:stamp, an audit's --fix.
  afterWrite: ({ files }) => {
    execSync(`oxfmt ${files.join(" ")}`, { stdio: "inherit" });
  },
});
```

`afterWrite` receives the command name and the absolute paths it wrote, and never runs on a dry run; a hook that throws
fails the run with exit `1`. Only a JS or TS config can hold it.

## JSON output

`--json` prints one document on stdout, shaped the same for every command:

```json
{
  "schemaVersion": 3,
  "command": "audit:links",
  "ok": false,
  "rootDir": "/repo",
  "target": ".",
  "elapsedSeconds": 0.12,
  "result": {
    "findings": [{ "file": "README.md", "line": 3, "text": "./missing.md", "message": "path does not exist" }],
    "scannedFiles": 158,
    "scannedPackages": 0,
    "fixedFiles": [],
    "allowlisted": 0
  }
}
```

`result` is the command's report: an audit's findings as above, a full `audit` run's `audits` (each with its `status` —
`clean`, `findings`, `skipped` or `error`), or a writing command's `packages`, one outcome each. A run that could not
happen prints `{ "schemaVersion": 3, "command", "ok": false, "error": { "code", "message" } }` instead, and warnings go
to stderr, so stdout always parses.

## Exit codes

| Code | Meaning                                                                                                |
| ---- | ------------------------------------------------------------------------------------------------------ |
| `0`  | Success.                                                                                               |
| `1`  | The run finished and reported a failure: findings, a package that failed, a failed `afterWrite` hook.  |
| `2`  | The run could not do its job: an unknown command or option, invalid config, a missing target, a crash. |

## Programmatic use

`runCli` runs the same CLI in-process and resolves to the exit code it would have exited with — the `codefast` binary is
a thin wrapper around it. The command still writes its output to stdout and stderr; read stdout yourself for the JSON.

```ts
import { runCli } from "@codefast/cli";

// `argv` follows the `process.argv` layout: the first two entries are ignored.
const exitCode = await runCli(["node", "codefast", "exports:generate", "--dry-run", "--json"]);
```

Its options make a run repeatable: `files` runs it over files held in memory, keyed by absolute path, with every write
kept there; `cwd` is the directory it starts from; and `clock` times it, so a constant clock fixes `elapsedSeconds`. Two
things still come from the disk: git, which `publish:prepare` (without `--force` or `--dry-run`) and `audit:docs --base`
run in the real directory, and a config that is a module; put a `codefast.config.json` in `files`.

`describeCommands()` returns every command as plain data, built from the same list the CLI registers: its name, its
group (`write` or `audit`), its description, the `[target]` help, its flags and options as the usage spells them, and
the key of the config section it reads (`audit.links`), when it reads one.

## How the codefast monorepo uses it

Root `package.json` scripts run the built CLI, each named `cli:` plus the command — `pnpm cli:audit` is what CI runs,
`pnpm cli:audit:links` one audit, `pnpm cli:exports:generate --check` the exports gate. `pnpm run version-packages` runs
`changeset version` then `codefast since:stamp`, and the release workflow runs `codefast publish:prepare` on a clean CI
checkout before `changeset publish`.

## Documentation

- [cli.codefastlabs.com](https://cli.codefastlabs.com) — guides, every command and the API reference.
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — the command model, the finding model and the source layout.
- [`DECISIONS.md`](./DECISIONS.md) — why the package exists and the choices that shape it.
- [`CHANGELOG.md`](./CHANGELOG.md) — release notes for every published version.

## Contributing

The package is developed in the [codefast monorepo](https://github.com/codefastlabs/codefast); the repo-wide
[contributing guide](../../CONTRIBUTING.md) covers setup, the test taxonomy, and the release flow.

## License

Released under the [MIT License](./LICENSE).
