# @internal/bench

The benchmark harness for the `benchmarks/*` suites: each library runs in its own child process, the libraries take
turns over several rounds, and a run writes one result file.

> **Private workspace package.** Never published to npm. [`DECISIONS.md`](./DECISIONS.md) records why it is shaped this
> way.

## A suite in three parts

1. **Scenarios**, declared once with `defineScenarios` from `@internal/bench/scenario`: an `id`, a `group`, a
   `description`, a `batch` (the calls the loop runs as one unit; a sample repeats it), and optionally a `check` that
   throws when one call's output shows the work did not happen, a `digest` every library must produce identically, and
   `checkCalls`, how many calls those two read when successive calls differ.
2. **One child entry per library**, which calls `runChild(scenarios, implementations)` from `@internal/bench/child`. An
   implementation is a builder: it sets up outside the timed loop and returns the function to time, one call per
   operation. A library with no builder for a scenario reads `—` for it.
3. **A bench entry**, which calls `runSuiteMain(suite)` from `@internal/bench` with the scenarios, the subject, its
   workspace package and the competitors. Each library names its child entry and any Node arguments it runs under.

[`benchmarks/tailwind-variants`](../../benchmarks/tailwind-variants) is a complete suite.

## Commands

A suite's `bench` script takes:

| Command                 | Does                                                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| `bench`                 | Builds the subject, runs every library for each round, prints the table, writes `bench-results/<time>.json` |
| `bench --save`          | The same, then writes the committed `results.json` and renders `RESULTS.md` from it, unless anything failed |
| `bench check`           | Runs every check, compares every digest and the saved page against its result; times nothing                |
| `bench ab <id>[,<id>…]` | Times the subject's working tree against its build at `--base` (default `HEAD`), alternating per round      |

Flags: `--only <ids>`, `--library <names>` (must include the subject), `--rounds <n>` (by default the fewest rounds at
or above `DEFAULT_ROUNDS` that let every library start equally often, and `AB_ROUNDS` for `ab`), `--quick` (short
sampling, and one round for a bench: a direction, never a figure) and `--seed <n>` (replays a run's scenario order).
`--save` refuses `--only`, `--library` and `--quick`, since the committed result covers the whole suite. An unknown flag
or id fails before anything runs; a `--` that pnpm forwards is ignored.

## How a figure is made

Each round spawns every library's child once, rotating which goes first. A child builds and checks every scenario it was
asked for, in an order shuffled from the round's seed, then warms every one up, and only then samples each in turn, so
the library has seen every row before any is timed. A sample is whole `batch`es of calls, as many as it takes to last
`MIN_SAMPLE_NS`, from a loop compiled for that scenario alone, so no two scenarios share its call site. A cell is the
median over rounds of each round's median sample, with the spread of the rounds beside it; a ratio is the subject's
throughput over the competitor's, marked `†` when either side spreads past `NOISY_SPREAD`, and the summary's geomean and
median run over the scenarios both measured. A library that failed a row, or whose digest differed, in any round has no
cell for it.

`ab` builds the base ref from `git archive` under the subject's own `node_modules/.bench-ab/`, and loads it into the
base side's child with a module hook in place of the working tree's `dist/`. The run fails if the hook did not take.
Only the subject differs between the sides; its workspace dependencies come from the current install on both. Read a
ratio against the spread of its own rounds, which `ab` prints: a ratio inside it is noise.

## Contributing

See the repository [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## License

Released under the [MIT License](../../LICENSE).
