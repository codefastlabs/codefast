# Decisions — `@codefast/typescript-config`

## Charter

**Problem.** Every package in a monorepo needs the same strict compiler settings, held to the runtimes its code ships
to, without each `tsconfig.json` restating them.

**Goals.**

- One strict, bundler-first baseline, with small presets for libraries, React and Next.js and an overlay for `tsc`
  builds.
- `lib` and `target` at the newest ECMAScript edition the [Node.js and browser floors](../../SUPPORT.md) both ship, so a
  builtin past the floor is a type error.
- Plain JSON with no runtime code; a project overrides any option locally.

**Non-goals.**

- Emitting: the presets type-check, and only the build overlay turns emit on.

The decisions below on TypeScript and subpath imports hold repo-wide; they live here because this package ships the
compiler settings every workspace extends.

## TypeScript 7 is every package's consumer floor

**Status:** Accepted

**Context.** TypeScript 7 alone emits the published `.d.ts` files, and is the one compiler the repo builds and
type-checks every package with.

**Decision.** The [TypeScript floor](../../SUPPORT.md#typescript) of every `@codefast/*` package is the compiler the
repo builds with, never the oldest release that happens to parse the declarations. This package declares it as its
`typescript` peer range.

**Consequences.** A `typescript` major bump raises the floor in the same change.

## A build loads only its runtime's ambient types

**Status:** Accepted

**Context.** An ambient type a program loads makes its globals legal everywhere in it, so a Node global, or explicit
resource management, can slip into code that runs in a browser that lacks it.

**Decision.** No preset loads `@types/node` or lists `ESNext.Disposable`, and `library-build.json` sets `types: []`. A
package whose code runs on Node sets `types: ["node"]` in its build config; a browser or universal package leaves it
empty. Explicit resource management stays out except where a package's API names it — `@codefast/di` and
`@codefast/di-testing` list `ESNext.Disposable` in their own `lib`.

**Consequences.** A Node global in browser or universal source fails the build, and test-only ambient types stay out of
every build.

## Internal imports use a bare `#` prefix

**Status:** Accepted

**Context.** The published `dist/*.js` ships `#` specifiers verbatim for a consumer's Node to resolve, and Node's ESM
resolver rejects a `#/`-prefixed specifier with `ERR_INVALID_MODULE_SPECIFIER` before 24.14, while the in-repo runners
resolve `#/` themselves and hide it.

**Decision.** Internal subpath imports use a bare `#` — `#components/button`, `#tests/…` — and the `imports` keys are
`#*`, `#tests/*` and `#examples/*` to match.

**Consequences.** A package resolves on any Node 24 a consumer installs it on, since npm does not enforce `engines` by
default. `codefast audit:publish` reports a `#/` specifier before it ships.

## `#` resolves through `package.json#imports`, never `paths`

**Status:** Accepted; for a benchmark run on Node's own type stripping, its candidate list is superseded by
[A benchmark on Node's type stripping maps `#*` to one `.ts` target](#a-benchmark-on-nodes-type-stripping-maps--to-one-ts-target)
and which apps set a custom condition is superseded by
[A docs site type-checks against workspace source](#a-docs-site-type-checks-against-workspace-source)

**Context.** `tsc`, Vite, Vitest and `tsx` all resolve `#` through the `imports` field, and the field is what a
consumer's tools read once the package leaves the repo; a `paths` mapping would be a second statement of the same map.

**Decision.** No `tsconfig` declares `paths` for internal aliases, and neither Vite nor Vitest sets
`resolve.tsconfigPaths`. Every `#*` source target lists its extension candidates — `./src/*` first, then `./src/*.ts`,
`./src/*.tsx`, `./src/*/index.ts`, `./src/*/index.tsx` — because `tsc` does no extension substitution on a bare
`./src/*`. Each `packages/*` tsconfig sets `customConditions: ["source"]`, because TypeScript's default conditions match
the `types` lane and would type-check `src/` against stale `dist/*.d.ts`.

**Consequences.** Cross-package imports resolve to the other package's `src`, so type-checking needs no prior build.
`apps/*` and `benchmarks/*` set no custom condition and consume the built `dist/`. `#styles.css?url` resolves on the
first candidate alone, which is why `./src/*` stays first.

## The three conditions are three audiences

**Status:** Accepted

**Context.** `tsc` emits `#` specifiers verbatim into `.d.ts` and `.js`, so the `imports` field keeps resolving after
the package is installed.

**Decision.** `source` → `./src/*` is the repo during development; `types` → `./dist/*.d.ts` is a consumer's `tsc`
resolving a `#` inside the shipped declarations; `default` → `./dist/*.js` is a consumer's Node resolving a `#` inside
the shipped JS. The two `dist` lanes never point at `src`.

**Consequences.** A consumer never type-checks or runs unbuilt source. `tsc --noEmit --traceResolution` prints the
condition a `#` specifier matched.

## A fallback array belongs only in a lane no real Node reads

**Status:** Accepted; for a benchmark run on Node's own type stripping, superseded by
[A benchmark on Node's type stripping maps `#*` to one `.ts` target](#a-benchmark-on-nodes-type-stripping-maps--to-one-ts-target)

**Context.** Node takes the first array entry it can parse, never checks that the file exists, and never falls through,
so a missing first candidate throws `ERR_MODULE_NOT_FOUND`. `tsx` reads only the first candidate, applying its own
extension probing to it.

**Decision.** Only the `source` lane, read by `tsc` and Vite, which both probe, keeps candidates; `types` and `default`
are single strings. `apps/*` may keep a bare array, except where raw Node resolves the import — `vite.config.ts`, which
Vite externalises, spells the extension to hit the first candidate. `benchmarks/*` drop the two `index` candidates and
keep `src/` flat, one `<group>.ts` per module and never an `index.ts`.

**Consequences.** A `#` specifier landing on a directory in a benchmark would throw `ERR_UNSUPPORTED_DIR_IMPORT` at
bench time while type-checking stays green, so the flat layout is what keeps it from arising.

## A benchmark on Node's type stripping maps `#*` to one `.ts` target

**Status:** Accepted; its scope is widened from `benchmarks/tv-next` to every such suite by
[Every benchmark on Node's type stripping takes the one `.ts` target](#every-benchmark-on-nodes-type-stripping-takes-the-one-ts-target),
and that suite is `benchmarks/tv` since
[The rebuilt suites replace the old ones](../../internal/bench/DECISIONS.md#the-rebuilt-suites-replace-the-old-ones).

**Context.** A benchmark that runs its TypeScript under plain `node`, with no loader in the timed process, has no
resolver that probes extensions: Node takes the first `imports` entry it can parse, so a `./src/*` first candidate
throws `ERR_MODULE_NOT_FOUND` on every `#` import. `tsc` resolves a target that already ends in `.ts`.

**Decision.** Such a benchmark (`benchmarks/tv-next`) maps `#*` to the single string `./src/*.ts`, so every `#`
specifier names a file stem and its `src/` may nest folders; it still has no `index.ts`. This replaces, for that suite
alone, the candidate list in
[`#` resolves through `package.json#imports`, never `paths`](#-resolves-through-packagejsonimports-never-paths) and the
flat layout in
[A fallback array belongs only in a lane no real Node reads](#a-fallback-array-belongs-only-in-a-lane-no-real-node-reads).
Its tsconfig sets `erasableSyntaxOnly`, so syntax Node cannot strip fails `check-types`.

**Consequences.** A `#` specifier can never land on a directory, because the target appends `.ts`. A `#styles.css`-like
import has no lane here; such a suite imports only TypeScript through `#`.

## Every benchmark on Node's type stripping takes the one `.ts` target

**Status:** Accepted; the suites it names are `benchmarks/tv` and `benchmarks/di` since
[The rebuilt suites replace the old ones](../../internal/bench/DECISIONS.md#the-rebuilt-suites-replace-the-old-ones),
and every suite now runs on Node's type stripping.

**Context.** The decision above names `benchmarks/tv-next` alone, but `benchmarks/di-next` also runs its TypeScript
under plain `node` and meets the same resolver.

**Decision.** Every benchmark that runs on Node's own type stripping maps `#*` to the single string `./src/*.ts`, sets
`erasableSyntaxOnly`, and may nest folders under `src/`, on the terms of
[A benchmark on Node's type stripping maps `#*` to one `.ts` target](#a-benchmark-on-nodes-type-stripping-maps--to-one-ts-target).

**Consequences.** A new suite on type stripping needs no decision of its own; a suite run through tsx keeps the
candidate list and the flat layout.

## The development condition is named `source`

**Status:** Accepted

**Context.** Vite and webpack enable `development` on their own in dev mode, so a package exporting raw `.tsx` under it
would hand that source to every consumer: `next dev` fails with `Unknown module type` while `next build` stays green.

**Decision.** The condition that points at `src` is `source`, which no tool enables unless asked.

**Consequences.** Consumers resolve `dist` in every mode; only a toolchain that opts into `source` reads `src`.

## A docs site type-checks against workspace source

**Status:** Accepted

**Context.** The docs sites `apps/{di,hub,ui}` run in dev with the `source` condition (`internal/docs-shell`'s Vite
config adds it), so a package edit shows without a build. Type-checking them against `dist/*.d.ts` would check a
different program from the one dev runs, and would need a build first.

**Decision.** The `apps/{di,hub,ui}` tsconfigs set `customConditions: ["source"]`, as `packages/*` do. Their production
build resolves the default conditions and reads `dist/`.

**Consequences.** Type-checking a docs site needs no prior build; its production build does. `apps/web` and
`benchmarks/*` set no custom condition and type-check against `dist/`.

## Code a dev server loads in Node resolves `#` to one `.ts` target

**Status:** Accepted; how `internal/docs-shell` maps `#` is superseded by
[A package has one `#` key per top-level folder](#a-package-has-one--key-per-top-level-folder)

**Context.** An app's dev server has Node load its Vite config under the `source` condition
([decision](../../internal/docs-shell/DECISIONS.md#a-dev-server-runs-from-source)). Node takes the first candidate of a
`source` list and probes no extension, so `./src/*` first throws `ERR_MODULE_NOT_FOUND`. Vite also takes the first
candidate and probes it, so a list that starts with `./src/*.ts` would lose the `.tsx` and CSS files behind it.

**Decision.** A package whose `src/` holds only `.ts` files and runs in that config maps the `source` lane of `#*` to
the single string `./src/*.ts`: `internal/docs-api`, `docs-capture` and `docs-content`. `internal/docs-shell`, which
also holds components and styles, keeps its candidate list and gives each config-time module a key with one `.ts`
target. This is the benchmarks' rule ([decision](#every-benchmark-on-nodes-type-stripping-takes-the-one-ts-target)) for
one more lane plain Node reads.

**Consequences.** `docs-api`, `docs-content` and `docs-shell` set `erasableSyntaxOnly`, so syntax Node cannot strip
fails `check-types`. The `types` and `default` lanes, and every published package, are unchanged.

## A package has one `#` key per top-level folder

**Status:** Accepted; supersedes how `internal/docs-shell` maps `#` in
[Code a dev server loads in Node resolves `#` to one `.ts` target](#code-a-dev-server-loads-in-node-resolves--to-one-ts-target)

**Context.** `internal/docs-shell` holds `.ts` modules that Node loads for a dev server beside components that only Vite
loads, and no one list in the `source` lane serves every tool that reads it. `tsc` tries each entry and adds no
extension, Vite takes the first entry and finds the extension, and Node opens the first entry as it is written. One key
for each module Node loads made the map grow with the code, and a missing key passed `check-types`.

**Decision.** `imports` has one key for each folder of code beside `package.json`: `#*` for `src/`, `#tests/*` for
`tests/` and `#examples/*` for `examples/`. Where no one list serves every tool, the `source` lane of `#*` names a
target for each, under a condition that the others do not set:

- `types`, which `tsc` sets: `./src/*.ts`, then `./src/*.tsx`.
- `module`, which Vite, Vitest and Nitro set: `./src/*`.
- `default`, which is left to Node: `./src/*.ts`. Node cannot run a `.tsx` file.

**Consequences.** A new module needs no key, whichever tool loads it. `check-types`, the unit tests of docs-shell and
its `tests/e2e/node/vite-config.test.ts` each fail without the target of their tool. A Vite or Nitro config that adds
`source` to its conditions keeps `module` beside it.

## License

Released under the [MIT License](./LICENSE).
