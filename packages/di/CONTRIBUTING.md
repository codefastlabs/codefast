# Contributing to `@codefast/di`

What is specific to this package. Setup, conventions, tests, changesets and the gate before a pull request are in the
repo-wide [contributing guide](../../CONTRIBUTING.md) and [`CLAUDE.md`](../../CLAUDE.md).

## Before you change the engine

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before touching `src/resolution/` or the registry, and find the invariants
the code you are changing depends on in its [invariants index](./ARCHITECTURE.md#invariants). Each names the test that
pins it; run that test first. A type test under `tests/types/` holds an invariant only if it stops compiling when the
invariant is removed — remove it once and check. When a change moves a shape or an invariant, update `ARCHITECTURE.md`
in the same change.

The sync and async pipelines live in one class, `resolution/resolver.ts`, because `#` private fields cannot span files.
Extend a collaborator (`resolution/cache/*`, `resolution/plan/compiler`) rather than growing the engine, within the rule
in [What `resolver.ts` holds](./ARCHITECTURE.md#what-resolverts-holds).

## The runtime floor is a compile error

`tsconfig.json` pins `lib` to `ES2025` plus `ESNext.Decorators` and `ESNext.Disposable`, so a builtin newer than the
[Node floor](../../SUPPORT.md#nodejs) or the [browser floor](../../SUPPORT.md#browsers) fails to compile here even on an
engine that ships it. The only disposal symbol the package calls at runtime is `Symbol.asyncDispose`. The package keeps
its own `Map` upsert helpers ([`core/map-upsert.ts`](./src/core/map-upsert.ts)) because `Map.prototype.getOrInsert` is
newer than the browser floor, though Node ships it. Reaching for anything newer means proving both floors ship it and
widening `lib` deliberately.

## Regenerate exports after moving a module

`package.json#exports` is generated from `dist/`, never edited by hand. After adding, moving or renaming a module:

```bash
pnpm --filter @codefast/di build
pnpm cli:exports:generate --dry-run   # review renamed specifiers
pnpm cli:exports:generate
```

A renamed specifier is a published rename, so the changeset lists it.

## Decorators in tests

Vitest transforms with Vite's Oxc, which lowers standard decorators, so [`vitest.config.ts`](./vitest.config.ts) needs
no plugin for them. A transform that touches decorator metadata has to keep `inject()` a callable object; use
`isInjectionDescriptor(value)` before walking a deps array.

## Guard performance on a hot-path change

A change to the resolver, `src/resolution/` or the registry is not free until measured. The method is in
[`internal/bench/README.md`](../../internal/bench/README.md) and the repo-wide steps in
[Performance changes](../../CONTRIBUTING.md#performance-changes):

```bash
pnpm --filter @benchmark/di bench ab [<ids>] --base main
```

- Compare the two builds with `bench ab`, which alternates them per round on one machine, not against an earlier
  session's numbers.
- Claim only the rows `ab` judges `faster` or `slower`; rerun an `inconclusive` one with more rounds.
- Measure cold paths too: container construction and registration (the `boot` rows) are invisible to the warm rows.
- Validate a performance idea by building the variant, measuring it and deleting it.
- A figure lives only in a run of [`benchmarks/di`](../../benchmarks/di/README.md), never in a source comment or a doc.

## Verify consumers

A change to the public API is verified against the code that uses it: `@codefast/di-testing`, which builds its beds on a
real container, the [examples](./examples/README.md) and the demos of the docs site, whose output is captured, and the
benchmark workloads, which run the built package:

```bash
pnpm build:packages
pnpm --filter @codefast/di-testing test
pnpm docs:capture:check
pnpm --filter @benchmark/di bench check
```

## License

Released under the [MIT License](./LICENSE).
