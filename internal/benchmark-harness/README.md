# @internal/benchmark-harness

Shared [tinybench](https://github.com/tinylibs/tinybench) harness for the `benchmarks/*` suites: a parent/child
subprocess protocol, environment fingerprinting, strict `BENCH_*` environment parsing, and one comparison report that
renders a pivot library against any number of competitors.

> **Private workspace package.** Never published to npm. It is consumed only by the benchmark suites in this repository
> through `workspace:*`.

- **One process per library.** Each library benchmarks in its own subprocess under its own tsconfig, so no two libraries
  share a heap and nothing is forced into another library's idiom.
- **Isolated runs are interleaved.** In the `bench` lane every library measures a scenario before the next scenario
  starts, and the starting library rotates, so drift over the run cannot land on one side of a ratio.
- **The report travels with its caveats.** Cells the reader should not cite carry a marker, and the summary counts them.
- **Nothing in `BENCH_*` fails quietly.** An unknown key, a misspelled value, or an out-of-range number throws before
  the run starts instead of silently measuring something else.

This file is the reference for the harness; [`GUIDE.md`](./GUIDE.md) is the measurement method a figure has to meet, and
[`DECISIONS.md`](./DECISIONS.md) records why the harness is shaped this way.

## Layout

The package is organised by role in the subprocess model. Every module is also reachable as a subpath export
(`@internal/benchmark-harness/parent/run-bench-subprocess`, and so on); the root export re-exports all of them.

| Area        | Owns                                                                                                                                                                                                                                                       |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shared/*`  | The framed stdout protocol, the `BENCH_*` spec map and its parsers (`env-keys`), the child's progress lines, and the `BenchSubprocessConfig` a suite declares per library                                                                                  |
| `child/*`   | What runs inside a bench subprocess: `runBenchmarkChildMain` (sanity checks, trials, payload), `collectFingerprint`, and the `BenchScenario` types                                                                                                         |
| `parent/*`  | What a suite entry runs: `runBenchLibraries` (run shape and progress display), `writeBenchRunArtifacts`, `runBenchScenarioListingMain`, `rebuildSubjectPackage`, and the paired A/B driver `runBenchAbMain`                                                |
| `report/*`  | Aggregation and quantiles, the pivot-vs-competitors tables (`comparison`), the `report.json` document (`comparison-document`), the reliability markers, the run diff and the run card                                                                      |
| `results/*` | Every suite's generated `RESULTS.md` and `results.json`: the page, the figure-free note types and their validation against the baseline, the facts file, and the bundle table and budget gate (`footprint`); `runResultsMain` is the `bench:results` entry |

A suite wires the harness in two files. Its parent entry runs every library with `runBenchLibraries`, builds a
`LibraryReport` per payload with `buildLibraryReport`, renders `renderComparisonMarkdownReport` and
`renderComparisonConsoleReport`, builds the `report.json` document with `buildComparisonDocument`, and hands everything
to `writeBenchRunArtifacts`. Each child entry calls `runBenchmarkChildMain` with the library's scenario collector.
[`benchmarks/di`](../../benchmarks/di) and [`benchmarks/tailwind-variants`](../../benchmarks/tailwind-variants) are the
two consumers.

## Two execution shapes

**Shared** (`runBenchSubprocess`, the `bench:fast` lane): one child per library runs that library's whole suite. Earlier
scenarios train the library's inline caches for later ones, so rows are order-dependent — and libraries run one after
another, so drift over the run lands on whoever ran later. The report states this run order and treats cross-library
ratios from it as provisional.

**Isolated** (`runBenchSubprocessesInterleaved`, what the `bench` lane sets through `BENCH_ISOLATE=true`): one child
**per scenario** per library. A discovery child (`BENCH_LIST`) reports each library's scenario ids, then
`BENCH_ONLY=<id>` workers run one scenario each. The parent schedules scenario-major — every library on the same
scenario before the next — and rotates which library goes first, then merges the trials back into one payload per
library. It is order-independent and the only shape whose cross-library ratios the report considers citable.

## Scenarios

A suite declares each scenario as a `BenchScenario` (`src/child/bench-scenario.ts`). Beyond its id, group, description
and `build()`:

- `batch` — how many logical operations one timed call performs; the report scales the call rate by it.
- `sanity()` — asserts the work actually happened, once before measuring; a scenario that fails it is skipped and the
  report lists it.
- `revision` — bumped when what one timed iteration does changes, so the viewer marks the run instead of reading the
  step as the library's.
- `excludeFromAggregates` — keeps the row in the table but out of the medians and geomeans, for rows whose sides do
  incomparable amounts of work.
- `comparesWithin` — the id of a baseline scenario this one is priced against inside the same library. A suite collects
  these into a `baselineOf` map and passes it to the comparison; the report then adds a "Within-group cost" table, each
  library's ratio of the row to its baseline, marked like any other ratio. The `tailwind-variants` suite uses it to
  price each with-merge row against its without-merge twin.
- `tier` and `requires` — see below.

### Tiers and the feature matrix

A scenario may declare a `tier`. A `contract` row measures public API and is what the libraries are compared on; an
`engine` row measures one library's internals, is owed by nobody else, and is deleted with the engine it names. A
scenario that declares none is a contract row. `BENCH_TIER=contract` runs one tier as a narrowed run, so a cross-library
run can skip the subject's instrumentation without becoming the suite's published state. Every observation row records
its tier.

A scenario may also declare `requires`, the features of a library's public API it cannot be written without, and each
library config may declare `features`, the ones its API offers — both in the suite's own vocabulary. When every library
declares, `bench:list` splits the libraries missing a row into `gaps` (their features allow it, nobody wrote it) and
`unsupported` (they cannot express it, so `—` is the honest cell), and prints a coverage line per library on stderr. A
library implementing a row while not declaring a feature it requires fails the listing.

## The report

Reports open with a **summary table, one row per competitor**: comparable rows, win/parity/loss counts inside the
`HEAD_TO_HEAD_PARITY_BAND`, median and geomean ratios, and how many of those rows carry the unreliable marker. A
geomean-by-group matrix follows, which keeps error-path groups separate from throughput groups, then the loss and parity
lists, the within-group table when a suite declares baselines, and the per-scenario table: the pivot's throughput and
one ratio column per competitor. The Environment section states the run order that produced the numbers.

Two markers qualify a cell:

- `†` (`UNRELIABLE_RATIO_MARKER`): the row's throughput sits above `THROUGHPUT_NOISE_CEILING_HZ_PER_OP`, where a single
  row's ratio moves between runs of the same build whatever its IQR says.
- `‡` (`NOISY_IQR_MARKER`): the cell's per-trial IQR exceeds `NOISY_IQR_FRACTION`, so its median is unstable within the
  run that printed it.

`collectFingerprint` stamps every payload with the runtime environment — Node and V8 versions, platform, CPU model and
count, `NODE_OPTIONS`, whether `gc` is exposed, and the measured library's installed version.

The console prints a scoreboard instead of the per-scenario table: per competitor `W · P · L`, the comparable count, the
median and geomean ratio and the worst loss; the geomean per group; and the reliable losses. When `latest.json` names a
run of the same configuration on the same CPU, Node and architecture, each aggregate gains a `Δ prev` over the rows both
runs measured, and the regressions and improvements beyond noise are listed row by row; `BENCH_BASELINE` pins the run to
diff against instead, and an unreadable pin is an error. A closing card states timing, profile, run order, sanity
failures, whether `latest.json` moved, and every library's version. The per-scenario table is one `BENCH_VERBOSE=true`
or `bench:report` away.

Progress goes to stderr through one display: a live block per library on an interactive terminal, one plain line per
milestone when piped, under `CI` or in verbose mode. `NO_COLOR` and `FORCE_COLOR` are honoured.

## Run artifacts

A run persists exactly one file. `writeBenchRunArtifacts` writes `observations.jsonl` into a timestamped directory under
the suite's git-ignored `bench-results/`, and — when the run is the whole suite — points its configuration's entry in
`bench-results/latest.json` at it:

| File                 | For                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `observations.jsonl` | Raw per-trial rows, one per `(library, trial, scenario)`, with the fingerprint and the run's config identity on every row |
| `latest.json`        | One pointer per run configuration (shape, profile, trial count): `{ runId }` of its newest whole-suite run                |

`report.md` and `report.json` are derived on demand, never persisted beside the trials: `parseRunObservations` recovers
each library's payloads and the run's shape from the one file, and a suite's `bench:report [run]` (or the viewer's
download) rebuilds them. Each row carries `isolated`, `mode` and `trialCount`, so a derived report records the
configuration the run actually used.

**A narrowed run does not move `latest.json`** — narrowed by scenario, tier or library. It writes its own directory and
says so on stdout, so each pointer means the whole suite. A run whose subject measured no rows does not move it either.

## The results page

Each suite's `RESULTS.md` is generated from the one run committed under its `baselines/` (the newest directory there),
so every figure on it can be re-read from the repository. A suite declares a `ResultsSuite` — its subject and
competitors, the comparison it already assembles for `bench:report`, its figure-free notes typed by its competitors'
names, and the sentences that describe it — and hands it to `runResultsMain`. That reads the baseline's
`observations.jsonl`, `footprint.json` and `notes.md`, validates the notes, and writes the page and `results.json`
formatted with oxfmt. `bench:results:check` writes nothing and fails when either committed file differs; it runs in CI
and in `pnpm verify`.

Validation refuses a figure in a note's prose (digits are fine inside code spans and link targets), a loss note naming a
row that no longer loses, and a loss below the throughput ceiling that no note names.

To accept a new pass:

1. `pnpm bench:baseline` in the suite — the full-profile isolated pass, read against the current baseline.
2. Move the new run's directory from `bench-results/` into `baselines/`, in place of the old one.
3. `pnpm bench:footprint --save` to record the bundle table beside it.
4. Write its `notes.md`: the commit it measured and what moved since the previous pass.
5. `pnpm bench:results`, and commit the page with the baseline.

`runFootprintMain` is the `bench:footprint` entry behind the bundle table: it rebuilds the subject, bundles each
library's smallest program with Rolldown for the browser, minified, and holds the subject's gzipped size to the
`footprint-budget.json` beside the suite; `--check` bundles only the subject. The budget is the measured size plus a
small headroom for gzip and bundler noise. A change that grows the bundle on purpose raises it in the same PR and says
why; one that shrinks it lowers it to the new size plus the same headroom. `bench:footprint:check` runs in CI and in
`pnpm verify`.

## Environment keys

[`src/shared/env-keys.ts`](./src/shared/env-keys.ts) is the single source: `BENCH_ENV_SPECS` declares each key's
accepted values, who may set it, and which Turbo tasks pass it through. The parsers, the keys the parent strips before
spawning a child, and an integration test asserting `turbo.json` lists every user-facing key all derive from that map.
Turbo runs in strict env mode, so a key missing from `passThroughEnv` is dropped for a run started at the repo root.

| Key                    | Effect                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `BENCH_MODE=fast`      | Smoke profile: shorter sampling windows, a single trial. Never a citable number                   |
| `BENCH_MODE=default`   | The default profile — the same as leaving `BENCH_MODE` unset                                      |
| `BENCH_MODE=full`      | Extended profile: longer windows, `--expose-gc` for one collection between trials                 |
| `BENCH_TRIALS=<n>`     | Trials per scenario; the harness refuses anything below `MINIMUM_TRIAL_COUNT`                     |
| `BENCH_ISOLATE=true`   | One subprocess per scenario, libraries interleaved — what the `bench` lane sets                   |
| `BENCH_ONLY=<id>,<id>` | Restrict the run to these scenario ids; a library implementing none of them measures nothing      |
| `BENCH_TIER=<tier>`    | Restrict the run to one scenario tier, `contract` or `engine`                                     |
| `BENCH_LIBRARY=<name>` | Restrict the run to these libraries, which must include the subject                               |
| `BENCH_BASELINE=<run>` | Diff against this run id, or a directory of runs (its newest member), instead of `latest.json`    |
| `BENCH_VERBOSE=true`   | Forward each child's stdout through the parent and print the per-scenario table                   |
| `BENCH_PORT=<n>`       | Preferred port for a suite's `bench:serve`                                                        |
| `PORT=<n>`             | Read by `bench:serve` when `BENCH_PORT` is unset: the port a launcher hands the process it starts |

On/off keys accept `1`, `true`, `yes` or `on` in any case. Numeric keys take digits only and are range-checked, so
`BENCH_TRIALS=3abc` and `BENCH_PORT=0` are errors. An unknown `BENCH_*` key is rejected too. `BENCH_LIST` is internal to
the parent/child protocol: the parent sets it per discovery child and strips it from every inherited environment.

## Usage

From the repo root:

```bash
pnpm bench            # every suite, one subprocess per scenario, interleaved — the lane to cite
pnpm bench:fast       # smoke profile: one shared process per library, for "did I break it"
pnpm bench:list       # every suite's scenario inventory as JSON on stdout, measuring nothing
pnpm bench:report     # derive report.md / report.json from each suite's latest run
pnpm bench:serve      # browse recorded runs (see ../benchmark-viewer)
```

The root scripts have `di:` and `tv:` twins that filter to one suite (`pnpm di:bench:fast`, `pnpm tv:bench:list`, …);
the root `package.json` lists them. The switches compose with any lane: `BENCH_MODE=full pnpm bench` is what
`bench:baseline` runs, without reading against `baselines/`. Every run rebuilds the suite's subject first, so it
measures the working tree rather than a stale `dist/`.

## Documentation

- [`GUIDE.md`](./GUIDE.md) — how to measure so the number survives.
- [`DECISIONS.md`](./DECISIONS.md) — why the harness is shaped this way.
- [`CHANGELOG.md`](./CHANGELOG.md) — release notes for this package.
- [`../benchmark-viewer`](../benchmark-viewer) — the server and browser app that read the JSONL these runs write.

## Contributing

See the repository [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## License

Released under the [MIT License](../../LICENSE).
