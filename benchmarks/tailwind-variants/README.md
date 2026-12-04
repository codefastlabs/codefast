# `@codefast/tv` vs `tailwind-variants` · `class-variance-authority`

A tinybench suite for variant-styling APIs. `@codefast/tv` is the subject; `tailwind-variants` is the API it replaces,
and `class-variance-authority` is the smaller-surface alternative people reach for instead.

> **Private benchmark suite.** Never published to npm. Run it rather than quoting it: every figure is one `pnpm bench`
> away.

**This is a first-party benchmark** — the same repository owns the library and the harness. Read it as a re-runnable
claim, not a neutral verdict. The suite runs on
[`@internal/benchmark-harness`](../../internal/benchmark-harness/README.md), which documents the run shapes, the report,
its markers and the `BENCH_*` keys; [`GUIDE.md`](../../internal/benchmark-harness/GUIDE.md) is the standard a number has
to meet.

## Run it

```bash
pnpm tv:bench                  # from the repo root — isolated and interleaved; the lane to cite
pnpm tv:bench:fast             # smoke: one shared process per library, one trial, never a claim
pnpm tv:bench:baseline         # the full-profile pass, read against the run in baselines/
pnpm tv:bench:ab <id>[,<id>…]  # two builds of @codefast/tv, paired and alternating
pnpm tv:bench:list             # the scenario inventory, measuring nothing
pnpm tv:bench:serve            # browse recorded runs
pnpm tv:bench:footprint:check  # the bundle gate: @codefast/tv's program against footprint-budget.json
pnpm bench:parity              # fails when the two tv() libraries resolve a shared row to different classes
```

From this directory the same scripts run without the `tv:` prefix. Every run rebuilds `@codefast/tv` first, so it
measures the working tree. The `BENCH_*` switches compose with every lane — see
[Environment keys](../../internal/benchmark-harness/README.md#environment-keys).

## The results page

[`RESULTS.md`](./RESULTS.md) and [`results.json`](./results.json) are generated from the run under `baselines/` by
`pnpm bench:results`, never edited; the harness README has
[the pipeline and the steps to accept a pass](../../internal/benchmark-harness/README.md#the-results-page). This suite
supplies its copy in `src/harness/results.ts` and the figure-free analysis of each loss in
`src/harness/results/notes.ts`.

The bundle gate holds the smallest program — one component with one variant, defined and rendered once — to
[`footprint-budget.json`](./footprint-budget.json); `pnpm bench:footprint` also prints `tailwind-variants`,
`class-variance-authority`, and the `cn` and `tailwind-merge` engines alone.

## What it measures

Each configuration shape runs **twice**, with merging enabled and without, and each with-merge row declares its
without-merge twin as `comparesWithin`, so the report's within-group table prices the merge step per library. The shapes
are the scenario groups:

| Group            | What it exercises                                                                      |
| ---------------- | -------------------------------------------------------------------------------------- |
| `simple`         | a handful of variants, no slots                                                        |
| `complex`        | many variants plus compound variants and booleans                                      |
| `slots`          | multi-slot components                                                                  |
| `compound-slots` | compound variants that target slots                                                    |
| `extends`        | a config extending another                                                             |
| `create-tv`      | a resolver made by the `createTV` factory; the factory call itself is outside the loop |
| `extreme`        | a deliberately oversized variant matrix                                                |
| `extreme-slots`  | the same, with many slots                                                              |
| `repeat-simple`  | the same few `simple` selections rendered again and again                              |
| `repeat-slots`   | the same few `slots` selections rendered again and again                               |
| `cn`             | `cn()` over a static class list with the caller's usually absent `className`           |
| `override`       | one button from many call sites, each passing its own `className`, some conflicting    |
| `slot-class`     | card slots each called with the `className` their sub-component was given              |
| `data-cells`     | table cells keyed by row status and column                                             |
| `wide-slots`     | many slots and compound-tested variants, every slot rendered                           |
| `unique-class`   | one button from many call sites, each with a `className` no earlier call passed        |

The last six run with merging only: they price the calls a component library makes on every render, where the merge is
part of the answer. Every loop hands each call a fresh props object, as React does on every render.

Three kinds of row are controls rather than comparisons and declare `excludeFromAggregates`:

- `define-only` — define a component without rendering it. An eager library compiles here and a lazy one defers to its
  first render, so the two sides do different work.
- `first-render` — define and render once; minus `define-only` it is the cost of the first render. Its `two-renders-*`
  and `three-renders-*` rows reach a lazy library's compile, and its `*-cold-*` rows give every definition a class of
  its own so no merge they reach has been seen before.
- `uncached-*` — `@codefast/tv` only, with its resolution cache and its engine's cache switched off, so the plan walk
  and the merge stay measured. They sit inside `simple` and `slots`, so `bench:serve` overlays them on the cached rows
  they should be read against.

The merge flag is always passed **explicitly** (`{ twMerge: true }` / `{ twMerge: false }`, from
`src/harness/bench-options.ts`), so the pair differ in implementation and not in configuration.
`class-variance-authority` has no merge option, so its "with merge" rows call `tailwind-merge` after `cva()` — the usual
production pairing. It has no slots, no extends and no factory, so it implements only the groups its API can express and
reads `—` on the rest; `pnpm bench:list` names them.

## Parity

`src/fixtures/scenario-parity.ts` holds each scenario's id, group and description once, and every side imports it. Both
`tv()` libraries run the same scenario code: each row in `src/scenarios/tv/` is a builder that takes a `TvLibrary`
(`src/lib/tv-library.ts`) and is called once per child with that child's adapter from `src/lib/`, so a loop cannot
differ between the two sides and no child loads another library's code. The adapters are also where the widened fixtures
meet each library's strict literal types, so that escape hatch is not spread through the scenarios.

Every shared row declares an `output`: the classes one timed iteration resolves, every slot included.
`pnpm bench:parity` runs each output through both libraries — the first calls, the compiling call, the cached answers —
and fails on the first line that differs, so a ratio never rests on two libraries doing different work. CI runs it
beside the results check.

## Documentation

- [`RESULTS.md`](./RESULTS.md) — where `@codefast/tv` stands against the field, generated from the committed baseline.
- [`GUIDE.md`](../../internal/benchmark-harness/GUIDE.md) — how to measure so the number survives.
- [`@internal/benchmark-harness`](../../internal/benchmark-harness/README.md) — run shapes, report, artifacts and keys.
- [`CHANGELOG.md`](./CHANGELOG.md) — release notes for this suite.
- [`packages/tv`](../../packages/tv) — the library under test.

## Contributing

See the repository [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## License

Released under the [MIT License](../../LICENSE).
