# `@codefast/di` vs InversifyJS · Awilix · tsyringe · Brandi · ditox · injection-js

A tinybench suite that runs the same dependency-injection workloads through seven containers and reports one table.
`@codefast/di` is the subject; the other six are the comparison. Each rival implements every row its public API can
express, in its own idiom, and nothing else.

> **Private benchmark suite.** Never published to npm. Results are recorded in [`RESULTS.md`](./RESULTS.md) and are
> meant to be re-run, not quoted from memory.

**This is a first-party benchmark.** The same repository owns the library and the harness, so read it as "here is the
workload we optimised for, and a re-runnable way to check the claim" — not as a neutral verdict. The suite runs on
[`@internal/benchmark-harness`](../../internal/benchmark-harness/README.md), which documents the run shapes, the report,
its markers and the `BENCH_*` keys; [`GUIDE.md`](../../internal/benchmark-harness/GUIDE.md) is the standard a number has
to meet before it belongs in `RESULTS.md`.

## Run it

```bash
pnpm di:bench                  # from the repo root — isolated and interleaved; the lane to cite
pnpm di:bench:fast             # smoke: one shared process per library, one trial, never a claim
pnpm di:bench:baseline         # the full-profile pass, read against the run in baselines/
pnpm di:bench:ab <id>[,<id>…]  # two builds of @codefast/di, paired and alternating
pnpm di:bench:list             # the scenario inventory and each library's coverage, measuring nothing
pnpm di:bench:serve            # browse recorded runs
pnpm di:bench:footprint:check  # the bundle gate: @codefast/di's program against footprint-budget.json
```

From this directory the same scripts run without the `di:` prefix, plus `pnpm instrument:alloc`. Every run rebuilds
`@codefast/di` first, so it measures the working tree. The `BENCH_*` switches compose with every lane — see
[Environment keys](../../internal/benchmark-harness/README.md#environment-keys).

## The results page

[`RESULTS.md`](./RESULTS.md) and [`results.json`](./results.json) are generated from the run under `baselines/` by
`pnpm bench:results`, never edited; the harness README has
[the pipeline and the steps to accept a pass](../../internal/benchmark-harness/README.md#the-results-page). This suite
supplies its copy in `src/harness/results.ts` and the figure-free analysis of each loss in
`src/harness/results/notes.ts`. The codefastlabs.com home page reads its scoreboard from `results.json`.

The bundle gate holds the minimal program — `Container`, `token`, bind a constant, resolve — to
[`footprint-budget.json`](./footprint-budget.json).

## The cast

Each library runs **in its own subprocess, under its own tsconfig, in its canonical mode**: `@codefast/di` with standard
decorators and `Symbol.metadata`; `inversify`, `tsyringe` and `injection-js` with legacy decorators and
`reflect-metadata`; `awilix`, `brandi` and `ditox` decorator-free (awilix's proxy cradle, brandi's and ditox's token
wiring). `src/harness/config.ts` declares each library and the features its public API offers; `src/*-benches.ts` is one
child entry per library and `src/scenarios/<library>/` its implementation of each row.

A competitor reads `—` on a row its features cannot express, and the report counts only the rows it ran. injection-js
covers the singleton-friendly rows only: Angular's `ReflectiveInjector` caches every provider per injector, so only a
root can be transient, and forcing a fully transient tree onto it would measure a proxy rather than the library.

## Scenarios

`src/fixtures/scenario-parity.ts` holds each scenario's id, group, description and batch factor once, and both sides
import them, so a batch factor cannot drift between two implementations. `src/fixtures/sanity.ts` holds the checks a
feature's meaning turns on — a transient row proves two resolves differ down to the dependency, a scoped row proves one
instance per scope, a collection row proves every binding came back once — and every side calls the same one.

**Groups** keep one kind of work from masquerading as another: `micro`, `realistic`, `fan-out`, `async`, `lifecycle`,
`scope`, `scale`, `boot`, `production`, `introspection`, and `failure` — error paths, reported apart. `slot-selection`
and `resolution` mix head-to-head rows with `@codefast/di`-only instrumentation: public name/tag criteria rows beside
the hoisted-versus-inline and injected-slot lanes, and nested-factory and property-injection rows beside the
compiled-plan lanes.

**Tiers.** A `contract` row is specified against the public API in [`spec/`](../../packages/di/spec/README.md) and is
what the libraries are compared on. An `engine` row names a lane of the current resolver — a compiled plan and its
escapes, the tag-key mask, the hoisted-versus-inline options object — and is instrumentation for this engine alone.
`BENCH_TIER=contract pnpm bench` runs the comparison without it.

**Features.** Every row's `requires` and every library's `features` are spelled in `src/fixtures/features.ts`, one line
per feature stating the public behaviour a library must offer to claim it. `pnpm bench:list` reads one against the other
and reports each library's gaps — rows somebody owes — apart from the rows it cannot express.

**The realistic graph runs in two lanes.** The factory lane wires `src/fixtures/realistic-graph.ts` through each
library's factory binding, so the resolver is measured with no class machinery in the way. The class lane
(`realistic-class.ts` under each library) wires the same nodes as constructor-injected classes in that library's own
idiom, which is how an application declares its services; `src/fixtures/realistic-class-graph.ts` is the sanity every
class-lane row runs.

## Instruments

`src/instruments/` holds what the comparison table cannot answer, and nothing else: `pnpm instrument:alloc` counts how
much a resolve allocates. `BENCH_ALLOC_OPERATIONS=<n>` changes the loop size and `BENCH_ALLOC_SHAPE=<id>` measures one
shape in a child;
[the guide](../../internal/benchmark-harness/GUIDE.md#when-the-claim-is-about-allocation-count-allocations) says when to
reach for it. Each shape runs the bench row's own scenario, and a shape the suite has no row for says so. Its figures
meet the same standard as a ratio and are published in a baseline's `notes.md` before a commit message quotes them.

For time there is no instrument, because the suite already is one:
`BENCH_LIBRARY=@codefast/di BENCH_ONLY=<id> pnpm bench` runs one scenario through the `@codefast/di` child alone,
isolated and over the profile's trials.

## Documentation

- [`RESULTS.md`](./RESULTS.md) — where `@codefast/di` stands against the field, generated from the committed baseline.
- [`GUIDE.md`](../../internal/benchmark-harness/GUIDE.md) — how to measure so the number survives.
- [`@internal/benchmark-harness`](../../internal/benchmark-harness/README.md) — run shapes, report, artifacts and keys.
- [`CHANGELOG.md`](./CHANGELOG.md) — release notes for this suite.
- [`packages/di`](../../packages/di) — the library under test; its `ARCHITECTURE.md` explains the shapes these rows
  exercise.

## Contributing

See the repository [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## License

Released under the [MIT License](../../LICENSE).
