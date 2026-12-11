# Decisions — `@internal/bench`

## Charter

**Problem.** Every `benchmarks/*` suite compares an `@codefast/*` package against upstream libraries. A comparison is
only useful if anyone can re-run it in minutes, read its code in one sitting, and get a number they can trust: each
library in its own idiom, drift spread evenly across the libraries, and the figure measured on the machine that asks.

**Goals.**

- A suite run is short enough to run before every hot-path change, not only before a release.
- A scenario is declared once; a library supplies only its implementation of it.
- Few concepts: scenario, library, round, result. Anything else has to earn its place with a decision here.
- One file per run, under the suite's git-ignored `bench-results/`; the repository commits the method, never a figure.
- Two builds of the subject can be compared paired and alternating.

**Non-goals.**

- A history viewer. History is the run files on the machine that made them, which `diff` compares.
- Per-scenario process isolation.
- Tiers, feature matrices, within-library baselines, or validated prose notes.
- A neutral verdict: the suites are first-party benchmarks, a re-runnable claim rather than an independent ruling.
- Publishing to npm.

## One subprocess per library per round

**Status:** Accepted

**Context.** Spawning one child per scenario per library multiplies the run's wall-clock by the scenario count, and it
is the main reason a full pass is too slow to run routinely. Libraries still need their own process: their tsconfigs,
decorator modes and heaps differ by construction.

**Decision.** A run is a number of rounds. In each round the parent spawns one child per library, rotating which library
starts, and each child measures every scenario it implements once, in an order shuffled from a seed the run records. A
scenario's figure is the median over rounds.

**Consequences.** Rows of one library share inline caches within a round, as they would in an application; the shuffle
keeps that from favouring the same rows every round. Drift lands on every library equally because they alternate. A
figure is only as stable as the number of rounds behind it, so the result records the round count.

## A scenario is declared once

**Status:** Accepted

**Context.** Writing each row once per library spreads its id, batch factor and correctness check across many files, and
lets them drift apart.

**Decision.** A suite declares each scenario's id, group, batch factor, check and digest in one place. A library's child
entry passes the harness a map from scenario id to a builder returning the timed function. A library that has no entry
for a scenario reads `—` for it; there is no feature vocabulary.

**Consequences.** Adding a competitor is one file of builders. A check failing on one library, or a digest differing
from the subject's, drops that library's cell and the run reports it. Where libraries can share the scenario code itself
(two implementations of one API), the builder takes the library as an argument.

## Flags, not environment keys

**Status:** Accepted; `bench` has no `--save`, by [Results are run, not committed](#results-are-run-not-committed).

**Context.** Configuration through `BENCH_*` environment keys needs a spec map, strict parsers, child stripping and a
Turbo pass-through list.

**Decision.** A run is configured by a subcommand (`check`, `ab`) and command-line flags (`--only`, `--library`,
`--rounds`, `--quick`, `--save`, `--seed`, `--base`). The parent passes a child what it needs as arguments, the A/B
redirect included.

**Consequences.** Nothing has to be listed in `turbo.json`. Flags reach a suite as `pnpm <script> <flags>`; a `--` pnpm
forwards is ignored wherever it was typed. A run's seed is printed and recorded, and `--seed` replays its scenario
order.

## The committed result is the published state

**Status:** Superseded by [Results are run, not committed](#results-are-run-not-committed); `apps/web` drops its reader
instead of moving to the new schema, by
[The rebuilt suites replace the old ones](#the-rebuilt-suites-replace-the-old-ones).

**Context.** A pipeline of committed baselines, notes, a facts file and a regenerated page makes accepting a new pass a
multi-step chore, so it is done rarely.

**Decision.** Every `bench` run writes one JSON file under the suite's git-ignored `bench-results/` and prints a console
table. `--save` also writes the suite's committed `results.json` and renders `RESULTS.md` from it. Accepting a pass is
committing those two files.

**Consequences.** The diff of `results.json` in review is the change in the numbers. Any reader of the old results
format, `apps/web`'s home page among them, moves to the new schema at cutover.

## Correctness checks run without timing

**Status:** Accepted; `check` compares no page with a result, by
[Results are run, not committed](#results-are-run-not-committed).

**Context.** A ratio means nothing if one side did less work, and that has to be guarded in CI without paying for a
benchmark run.

**Decision.** A scenario may declare a digest of a call's output, which every library must produce identically, over as
many calls as it takes to cover calls that differ. `check` runs every scenario's check and digest on every library,
times nothing, and reports every failure and mismatch; it also fails when `RESULTS.md` is not the render of
`results.json`. It replaces the separate parity and results lanes.

**Consequences.** CI gets one cheap command per suite. A digest is the suite's to define, so it says what "the same
output" means for that suite.

## Paired A/B of two builds

**Status:** Accepted; its ratio is a median of round ratios, judged per row, by
[A verdict is reached in code](#a-verdict-is-reached-in-code).

**Context.** "Did my change make this faster?" compares two builds of the subject, and a cross-library ratio cannot
answer it.

**Decision.** `ab <ids> [--base <ref>]` builds the subject at the base ref and at the working tree, then runs the
subject's child against each build, alternating which goes first, for the given rounds, and reports the ratio of medians
with every round's ratio.

**Consequences.** The working tree is never rewritten; the base build is extracted with `git archive` and cached per
commit under the subject's own `node_modules/`, where it resolves its dependencies and tools as the working tree does.
Only the subject itself differs between the sides: its workspace dependencies come from the current install on both.

## The harness owns its timing loop

**Status:** Accepted

**Context.** [The timing-engine research note](../../docs/research/benchmark-timing-engine.md) found that neither
tinybench nor mitata times every library on a scenario the same way: one times a single call per sample, the other picks
its batch from a cold first call.

**Decision.** The harness times with its own loop, from a loop compiled for each scenario alone. A child warms up every
scenario before it samples any, so the state a row is timed in does not depend on the shuffled order it runs in. A
sample is whole batches of the scenario's calls, as many as its warmup shows it needs to last a minimum duration, and
sampling runs until both a minimum sample count and a time budget are reached. One loop serves sync and async calls, the
latter awaiting each one. A cell's spread is the range of its rounds over their median; a ratio either of whose sides
spreads past a threshold is marked as a direction, not a figure.

**Consequences.** The loop is the harness's to keep correct across V8 and Node majors. A faster library takes more calls
per sample than a slower one; every call still runs through the same loop, so a time per call compares. A scenario's
batch is only the unit a sample repeats.

## Built beside the suites it replaces

**Status:** Accepted; carried out, except that `apps/web` drops its scoreboard instead of moving to the new schema and
the tailwind-variants suite becomes `benchmarks/tv` rather than taking the old name, by
[The rebuilt suites replace the old ones](#the-rebuilt-suites-replace-the-old-ones).

**Context.** A rewrite needs the old harness running until the new one covers what it should, so the two can be read
side by side.

**Decision.** The new harness is `internal/bench` and the new suites are `benchmarks/di-next` and `benchmarks/tv-next`.
At cutover the old harness, viewer and suites are deleted, the new suites take the old directory names, and `apps/web`
and CI move to the new commands and schema in the same change.

**Consequences.** Until cutover the repository carries both, and the old results stay the published ones.

## The rebuilt suites replace the old ones

**Status:** Accepted; the suites commit no results, by [Results are run, not committed](#results-are-run-not-committed).

**Context.** The rebuilt suites cover what the old ones should, so carrying both only doubles the commands, the CI lanes
and the docs a reader has to tell apart. A suite is named after its subject package, so the one measuring `@codefast/tv`
is `tv`, as the one measuring `@codefast/di` is `di`.

**Decision.** `internal/benchmark-harness`, `internal/benchmark-viewer` and the old suites are deleted.
`benchmarks/di-next` becomes `benchmarks/di` (`@benchmark/di`) and `benchmarks/tv-next` becomes `benchmarks/tv`
(`@benchmark/tv`), each keeping the package's changelog and version. A suite's `bench:check` script runs its
`bench check`, the root `pnpm bench:check` runs every suite's, and CI runs that in place of the footprint, results and
parity lanes. `apps/web`, which is to be retired, drops its home-page scoreboard instead of moving to this harness's
schema, so nothing outside a suite reads its `results.json`.

**Consequences.** The suites' committed results are the published ones. No lane budgets a subject's bundle any more;
bringing one back is a decision of its own. A decision elsewhere that names a `-next` directory reads as its new name.

## Every command prints one document

**Status:** Accepted

**Context.** Agents run the suites as often as people do. A usability trial gave four fresh agents a real task each — a
regression check since a release, a new row, a losing row to explain, a refresh of the committed result — and every one
reached a sound answer only by writing a script the harness lacked: scraping ids out of `scenarios.ts`, parsing `ab`'s
text by eye, dumping each library's output, comparing old and new results by hand.

**Decision.** Every command reduces its run to one typed document (`RunResult`, `CheckResult`, `AbResult`, `ResultDiff`,
`Catalog`, `ProfileResult`), each with a schema version and exported from the package. The text report is one rendering
of it; `--json` prints the document itself. The document goes to stdout, progress and notices to stderr, and the exit
code says whether the command found a failure. Which flags a command takes, and its usage line, come from one table in
`flags.ts`.

**Consequences.** A reader never parses a table. A new command is a document, a renderer and a row in the table. `bench`
names its run files `run-<time>.json`, beside `ab-<time>.json`, so a reader can tell them apart.

## A verdict is reached in code

**Status:** Accepted; supersedes the ratio of medians in [Paired A/B of two builds](#paired-ab-of-two-builds).

**Context.** `ab` printed every round's ratio and left the call to the reader. The guidance to read a ratio against its
rounds' spread was prose, so two readers of one run could disagree, and a single outlying round made a reader unsure
whether to call a regression.

**Decision.** `ab` judges each row from its round ratios. Its ratio is the median of the round ratios, which pairs each
round's two sides. A row is `faster` or `slower` when that ratio is at least `MIN_EFFECT` from 1× and a two-sided sign
test over the rounds puts its direction below `SIGNIFICANCE`; `unchanged` when it is within `MIN_EFFECT`; and
`inconclusive` otherwise. `ab` with no ids judges every row the subject implements, and the result says whether the two
builds are byte-identical.

**Consequences.** The sign test reads only each round's direction, so one outlying round moves the ratio little and
cannot flip a verdict alone. With the default rounds a verdict needs every round to agree; more rounds tolerate dissent.
A change smaller than `MIN_EFFECT` is never claimed by one run.

## Results are run, not committed

**Status:** Accepted; supersedes
[The committed result is the published state](#the-committed-result-is-the-published-state).

**Context.** The suites exist for agents and maintainers to learn where the subject stands against its competitors, and
nothing renders a committed figure: the sites show no benchmark results, and the package READMEs only pointed at
`RESULTS.md`. A committed result aged between refreshes, came from whichever machine last saved it, and misled the
agents that read it as current. Keeping it meant choosing a canonical machine, saving a full run for every new row, and
reviewing number churn. A run answers the same question on the machine that asks, and `ab` answers whether the subject
changed more precisely than any figure kept in git.

**Decision.** No suite commits `results.json` or `RESULTS.md`, and `bench` has no `--save`. Every run writes its file
under the git-ignored `bench-results/`. `diff` compares two runs, by default the two newest, naming a machine or runtime
difference first, then library versions, rows added and dropped, and ratios that moved past `DRIFT_THRESHOLD` with both
sides quiet in both runs. `check` checks the rows on every library and nothing else.

**Consequences.** A reader who wants a figure runs the suite. No doc quotes a figure, and a package's README names its
suite instead. A row is added without a saved result. A change of machine between two runs is named, never hidden.

## Diagnosis is part of the harness

**Status:** Accepted

**Context.** "Why is this row slow?" and "what did each library actually return?" had no command, so answering them
meant re-creating a scenario outside the harness and parsing a raw CPU profile.

**Decision.** `profile <id>` runs one row on one library, in a child sampling long enough for the row's own frames to
dominate, under V8's CPU profiler, and summarizes the functions with the most self time. `check --show` reports every
library's digest of every row it checked. `list` reports every scenario and which libraries implement it, from a child
mode that builds nothing.

**Consequences.** A profile is a child per row, which the charter rules out for measurement; it is a diagnosis and
produces no figure. The raw `.cpuprofile` stays under `bench-results/` for a profile viewer.

## A profile compares two libraries by origin

**Status:** Accepted; extends [Diagnosis is part of the harness](#diagnosis-is-part-of-the-harness).

**Context.** A second usability trial asked fresh agents to explain a losing row. Each ran `profile` once per library
and joined the two summaries by hand, and each had to read past the suite's adapter frames and the harness's sampling
loop, which crowded the top of the list without saying anything about either library.

**Decision.** `profile <id> --vs <name>` profiles the row on a second library after the first (`--library`, default the
subject), one child each, and prints one `ProfileResult` with a side per library. Every frame's self time goes to one
origin, decided by its script: `library` (an installed package, the subject's build, or code compiled at runtime with no
URL), `runtime` (V8's own code and Node's `node:` modules), `suite` (the suite's files outside `node_modules/`) or
`harness` (this package, and the sampling loop, which names itself with a `sourceURL`). A side lists only its `library`
and `runtime` functions and reports every origin's share, so the suite's and the harness's frames are counted, not
dropped. With two sides, `shared` pairs the functions both ran, the widest gap in share first. The summary's schema goes
to 2.

**Consequences.** Two sides are profiled one after the other, not alternated, so a profile stays a diagnosis and its
shares, not its milliseconds, are what compare. V8 can charge an inlined callee's time to its caller, so an origin's
share is a lead to confirm in the raw profile, not a verdict. Code a library compiles at runtime reads as the library's,
which also claims a suite's or a dependency's generated code if one ever compiles any without a URL. A reader who needs
the adapter's frames opens the raw `.cpuprofile`.

## A suite answers an agent's first questions

**Status:** Accepted; extends [Every command prints one document](#every-command-prints-one-document).

**Context.** An agent starting on a suite asks, before anything else, what the suite measures, how long a command will
take, and where the subject is behind. Without help it guesses a flag, picks a timeout shorter than a full run, and
works out the losing rows from every cell by hand. It also took a ratio at face value on rows where one library ended
its child container asynchronously and another did not end it at all.

**Decision.**

- `--help`, `-h` or `help` prints the usage and exits 0.
- `list` estimates how long `bench`, `bench --quick` and `bench ab` take, in each round, from every implemented cell's
  sampling budget and a fixed cost to start each child.
- A run's summary lists, per competitor, the rows the subject loses, furthest first, each marked noisy or not.
- A row compares the same work on every library that implements it. A library that cannot do that work reads `—`. Doing
  less, such as dropping a container where the row ends it, does not count as implementing the row.

**Consequences.** An agent sizes its timeout from `list` and reads the gaps from `summary[].behind` without recomputing
them. A suite splits a row whose libraries would do unlike work. In `benchmarks/di`, the request rows drop their child,
and ending a child is a `lifecycle` row of its own.

## License

Released under the [MIT License](../../LICENSE).
