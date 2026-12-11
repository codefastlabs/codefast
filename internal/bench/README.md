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

A suite's `bench` script takes one command; an unknown command, flag or id fails before anything runs and prints the
usage of every command.

| Command               | Answers                                  | Does                                                                                                                                 |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `bench list`          | What does the suite measure?             | Every scenario, its group and description, and which libraries implement it; runs nothing                                            |
| `bench check`         | Does every library do the same work?     | Runs every check, compares every digest with the subject's, and checks the committed result covers the suite; times nothing          |
| `bench`               | How does the subject compare?            | Builds the subject, runs every library for each round, writes `bench-results/run-<time>.json`                                        |
| `bench --save`        | What are the published numbers?          | The same, then compares the run with the committed result, and writes `results.json` and renders `RESULTS.md` unless anything failed |
| `bench ab [<ids>]`    | Did my change make the subject faster?   | Times the subject's working tree against its build at `--base` (default `HEAD`), alternating per round, with a verdict per row       |
| `bench diff [<file>]` | What changed since the committed result? | Compares a run file (default: the newest) with `results.json`: machine, versions, rows, and ratios that moved                        |
| `bench profile <id>`  | Where does a row spend its time?         | CPU-profiles one row on one library (default: the subject) and lists the functions with the most self time                           |

Flags: `--only <ids>`, `--library <names>` (must include the subject, except for `profile`, which takes one name),
`--rounds <n>` (by default the fewest rounds at or above `DEFAULT_ROUNDS` that let every library start equally often,
and `AB_ROUNDS` for `ab`), `--quick` (short sampling, and one round for a bench: a direction, never a figure),
`--seed <n>` (replays a run's scenario order), `--base <ref>` (any git ref: a branch, a commit, or a release tag such as
`@codefast/di@0.16.0`), `--show` (with `check`: every library's digest of every row) and `--json`. `--save` refuses
`--only`, `--library` and `--quick`, since the committed result covers the whole suite. A `--` that pnpm forwards is
ignored.

### Output

- **stdout** carries the command's document: the text report, or with `--json` the same document as JSON (`RunResult`,
  `CheckResult`, `AbResult`, `ResultDiff`, `Catalog` or `ProfileResult`, each exported with its schema version from
  `@internal/bench`).
- **stderr** carries progress and notices: rounds, builds, and the files written.
- **Exit code** 0 when the command succeeded, 1 when it found a failure (a failed check, a differing digest, a stale
  committed result, a row `ab` could not measure on both sides), 2 when the command line was wrong. A verdict of
  `slower` is a finding, not a failure.
- **Files** under the git-ignored `bench-results/`: `run-<time>.json` per bench, `ab-<time>.json` per `ab`, and
  `profiles/<time>/` per profile, holding the raw `.cpuprofile` for Chrome DevTools or an editor.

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

## Comparing with the committed result

`diff`, and `--save` before it overwrites anything, compare a run with the committed `results.json`. A different machine
or runtime is named first, since absolute throughput then does not compare. Then come library versions, rows added or
dropped, the subject's median throughput change, and every subject-over-competitor ratio that moved past
`DRIFT_THRESHOLD` with both sides quiet in both runs. Separate runs move ratios on their own, so nothing a diff lists is
a claim about the subject: confirm one with `ab`.

`check` fails when the committed `results.json` lacks a row or a library the suite has, or has one it no longer
declares, as well as when `RESULTS.md` is not its render: adding a row means saving a new result in the same change.

## Contributing

See the repository [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## License

Released under the [MIT License](../../LICENSE).
