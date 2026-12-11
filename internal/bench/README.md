# @internal/bench

The benchmark harness for the `benchmarks/*` suites: each library runs in its own child process, the libraries take
turns over several rounds, and every command prints one document — a text report, or the same document as JSON.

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

[`benchmarks/tv`](../../benchmarks/tv) is a complete suite.

## Commands

A suite's `bench` script takes one command; `--help` prints the usage of every command, and an unknown command, flag or
id fails before anything runs and prints the same. Start with `bench list`: beside the rows, it estimates how long
`bench`, `bench --quick` and `bench ab` take on the suite, so a caller with a time limit knows to raise it or run the
command in the background.

| Command                           | Answers                                | Does                                                                                                                           |
| --------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `bench list`                      | What does the suite measure?           | Every scenario, its group and description, and which libraries implement it; runs nothing                                      |
| `bench check`                     | Does every library do the same work?   | Runs every check and compares every digest with the subject's; times nothing                                                   |
| `bench`                           | Where does the subject stand?          | Builds the subject, runs every library for each round, writes `bench-results/run-<time>.json`                                  |
| `bench ab [<ids>]`                | Did my change make the subject faster? | Times the subject's working tree against its build at `--base` (default `HEAD`), alternating per round, with a verdict per row |
| `bench diff [<before> [<after>]]` | What changed between two runs?         | Compares two run files (default: the two newest): machine, versions, rows, and ratios that moved                               |
| `bench profile <id>`              | Where does a row spend its time?       | CPU-profiles one row on one library (default: the subject), or on two with `--vs`, and lists its heaviest library frames       |

Flags: `--only <ids>`, `--library <names>` (must include the subject, except for `profile`, which takes one name),
`--rounds <n>` (by default the fewest rounds at or above `DEFAULT_ROUNDS` that let every library start equally often,
and `AB_ROUNDS` for `ab`), `--quick` (short sampling, and one round for a bench: a direction, never a figure),
`--seed <n>` (replays a run's scenario order), `--vs <name>` (with `profile`: a second library to profile the row on),
`--base <ref>` (any git ref: a branch, a commit, or a release tag such as `@codefast/di@0.16.0`), `--show` (with
`check`: every library's digest of every row) and `--json`. A `--` that pnpm forwards is ignored.

### Output

- **stdout** carries the command's document: the text report, or with `--json` the same document as JSON (`RunResult`,
  `CheckResult`, `AbResult`, `ResultDiff`, `Catalog` or `ProfileResult`, each exported with its schema version from
  `@internal/bench`).
- **stderr** carries progress and notices: rounds, builds, and the files written.
- **Where the subject is behind**: a run's `summary` gives, per competitor, every row the subject loses as `behind`,
  furthest first, each marked `noisy` when either side spread past `NOISY_SPREAD`; the text report lists the same.
- **Exit code** 0 when the command succeeded, 1 when it found a failure (a failed check, a differing digest, a row `ab`
  could not measure on both sides) or could not run, 2 when the command line was wrong. A verdict of `slower` is a
  finding, not a failure.
- **Files** under the git-ignored `bench-results/`: `run-<time>.json` per bench, `ab-<time>.json` per `ab`, and
  `profiles/<time>/<n>-<library>/` per side of a profile, holding the raw `.cpuprofile` for Chrome DevTools or an
  editor.

## How a figure is made

Each round spawns every library's child once, rotating which goes first. A child builds and checks every scenario it was
asked for, in an order shuffled from the round's seed, then warms every one up, and only then samples each in turn, so
the library has seen every row before any is timed. A sample is whole `batch`es of calls, as many as it takes to last
`MIN_SAMPLE_NS`, from a loop compiled for that scenario alone, so no two scenarios share its call site. A cell is the
median over rounds of each round's median sample, with the spread of the rounds beside it; a ratio is the subject's
throughput over the competitor's, marked `†` when either side spreads past `NOISY_SPREAD`, and the summary's geomean and
median run over the scenarios both measured. A library that failed a row, or whose digest differed, in any round has no
cell for it. The text report shows the subject's spread; every library's is in the run file.

## How `ab` reaches a verdict

`ab` builds the base ref from `git archive` under the subject's own `node_modules/.bench-ab/`, and loads it into the
base side's child with a module hook in place of the working tree's `dist/`. The run fails if the hook did not take.
Only the subject differs between the sides: its workspace dependencies, the harness and the scenarios come from the
working tree on both. When the two `dist/` directories are byte-identical, the report says so: every difference is then
noise.

Each round times both sides, alternating which goes first, and a row's ratio is the median of its round ratios, new over
base. Each row of an `AbResult` carries that `ratio`, its `roundRatios`, their lowest and highest as `low` and `high`
(the text report's Rounds column), the sign test's `p`, and its `verdict`. Its verdict is reached in code, from
`MIN_EFFECT` and `SIGNIFICANCE` in [`src/verdict.ts`](./src/verdict.ts), both printed with the result:

- **faster** or **slower**: the ratio is at least `MIN_EFFECT` away from 1×, and a sign test over the rounds puts its
  direction past `SIGNIFICANCE`. With the default rounds every round has to agree; with `--rounds 10`, one may dissent.
- **unchanged**: the ratio is within `MIN_EFFECT` of 1×, however consistent the rounds.
- **inconclusive**: the ratio clears `MIN_EFFECT` but the rounds disagree on its direction; rerun with more rounds
  before claiming anything.

## Comparing two runs

No suite commits a result: a figure is what a run on the machine at hand measures, and every run keeps its file under
`bench-results/`. `diff` compares two of them. A different machine or runtime is named first, since absolute throughput
then does not compare. Then come library versions, rows added or dropped, the subject's median throughput change, and
every subject-over-competitor ratio that moved past `DRIFT_THRESHOLD` with both sides quiet in both runs. Separate runs
move ratios on their own, so nothing a diff lists is a claim about the subject: confirm one with `ab`.

## How `profile` reads a profile

`profile <id>` runs the row alone in a child under V8's CPU profiler; `--vs <name>` runs it again on a second library
and puts both in one `ProfileResult`, `--library` first (default: the subject). Every frame's self time goes to one
origin:

- `library`: an installed package, the subject's build, or code compiled at runtime with no URL, listed as
  `(generated)`.
- `runtime`: V8's own code, listed as `(native)`, and Node's `node:` modules.
- `suite`: the suite's own files, such as its adapters.
- `harness`: this package, and the sampling loop it compiles, which names itself `bench:sampler`.

Each side reports the four origins' shares and its heaviest `library` and `runtime` functions; `suite` and `harness`
frames count only toward their share. A large `suite` share points at the adapter, but V8 can charge an inlined library
function to its caller, so confirm it in the raw profile. With two sides, `shared` lists the functions both ran, such as
the garbage collector, the widest gap in share first. Compare shares, not milliseconds: each side samples for a fixed
time, not a fixed amount of work.

## Contributing

See the repository [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## License

Released under the [MIT License](../../LICENSE).
