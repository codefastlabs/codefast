# How to measure so the number survives

The method every `benchmarks/*` suite holds a figure to before it goes in a suite's `RESULTS.md` or a commit message.
The harness mechanics these rules lean on — run shapes, markers, environment keys — are in [`README.md`](./README.md).

## Two questions, two methods

**"Did my change make this faster?"** compares two builds of the same library. Nothing else may differ, and both builds
run in the same time window.

**"Are we faster than library X?"** compares two libraries whose versions, decorator modes and heaps differ by
construction. The only defensible figure is a ratio measured with both sides interleaved.

Never answer the first question with a cross-library ratio. It moves when the competitor's version changes, when the
machine warms up, or when one side runs later — none of which is your change.

## When a change earns a new row

Adding a row and guarding the rows already there are different jobs; do them in different commits.

- **A guard row is only worth having while it stays identical** — same id, batch and workload. A feature that forces an
  existing row to change shape is not backward-neutral: add a new row beside it. When a row must change what one timed
  iteration does anyway, bump its `revision`, so the viewer marks that run as a measurement change rather than a library
  regression.
- **A coverage row lands in its own commit, ahead of the feature.** Swapping the source runs both sides against the same
  `benchmarks/` tree, so a row reaching for an API only one side has throws or fails its `sanity()` on the other — and
  an A/B you cannot run is not evidence. Where the API does not exist yet, the row measures the nearest existing shape
  and the feature commit adds the variant.

A change earns a row when:

- **It adds a branch to a measured path that no row executes as the thing under test.** A row where the branch is only a
  lever — the hook that makes a compiler decline, say — measures something else, and moves for reasons of its own.
- **The new cost scales with something** — handlers per binding, tags per token, depth. A row at the smallest size
  cannot see a shape that is free there and quadratic beyond it.
- **Work moves between phases**, bind-time against resolve-time. A resolve row cannot see a cost paid at bind.
- **A failure path starts being paid per request.** Error paths go in their own group.

A branch that lands on a measured path but is never taken does not earn a row. Name the rows that must not move before
measuring, and read one that moves as an inlining accident until shown otherwise.

**Every row declares its [tier](./README.md#tiers-and-the-feature-matrix) and what it requires.** A `contract` row is
written against the public API only — the package's spec, not its `ARCHITECTURE.md` — because a row that names an engine
lane stops meaning anything when that lane is rewritten, which is when the suite is needed most. An `engine` row may
name the lane and is instrumentation in exchange. Before adding a competitor's row, read the gaps `bench:list` reports:
they are the coverage the suite already knows it owes.

Rows are not free: suite wall-clock multiplies by trials and by isolated subprocesses. A row whose two sides do
incomparable work takes `excludeFromAggregates: true` and a `what` that says why. It then contributes to no published
figure, so a win there does not pay for a loss on a head-to-head row.

## Comparing two builds: paired, alternating, best-of

This compares two builds of the subject itself, and there is one method: **swap the source.** Every lane that goes
through a suite's `src/harness/run.ts` rebuilds the subject's `dist` from `src` before it spawns, unconditionally, so
what is in the subject's `src` is what gets measured.

Measure each side with an isolated pass narrowed to the target rows and the subject, alternate which side goes first
between consecutive experiments, and report the ratio of the two medians, every experiment's ratio and both sides'
per-trial spreads. `bench:ab` runs exactly this: the shared driver (`runBenchAbMain`) materialises the subject's `src`
per side — a git ref, or the working tree for the new side — and restores the working tree on any exit.

```bash
pnpm di:bench:ab <id>[,<id>…] [--base <ref>] [--new <ref>] [--experiments <n>] [--mode fast|default|full]
```

`--base` defaults to `HEAD~1`; the other defaults are in `src/parent/ab-request.ts`, and `pnpm tv:bench:ab` is the same
for `@codefast/tv`. Swap by hand only for a comparison the driver does not cover.

**Gate the full pass with a fast one.** `BENCH_MODE=fast` on the target rows and the subject alone answers "does this
win at all?"; only a change that wins there earns the full pass a commit or a baseline quotes. A fast pass is a
direction, never a figure.

**Never A/B a whole suite in one process.** Scenarios that share an isolate share inline caches and optimisation state,
so a change to a function several rows exercise shows up compressed, and its cost lands on the wrong commit. Compare per
scenario.

**Isolation covers the measuring loop, not the setup.** An isolated child builds every scenario of its library before it
filters to the one it measures, so the shared call sites have seen every shape in the suite by the time the row runs.
That is deliberate — an application sees many shapes too — and it means a row's number includes how much its lane leans
on inlining. When a row reads slower in the harness than its function does alone, time the closure its `build()` returns
in two standalone probes — one that builds only the row's own family, one that runs the library's full collector first —
before calling it an engine deficit. The gap between them is the lane's dependence on inlining, not a regression.

**Measure the rows your change cannot touch alongside the ones it should.** Alternating the order makes drift cancel
instead of accumulate, and an in-run control is the only thing that separates drift from a change. A row with no reason
to move that moves is a regression of its own: collapsing a memoised accessor or removing a fast lane that looks like
duplication can cost a row elsewhere.

**Escape hatch — swapping `dist` directly.** Only when a side cannot be put in `src`: a published version, an archived
build. Copy each side's prebuilt directory over the subject's `dist` and run the library's child entry directly, the
command the parent spawns (for DI,
`TSX_TSCONFIG_PATH=tsconfig.codefast.json node --import tsx/esm src/codefast-benches.ts`). Never use a `run.ts` lane for
this: its rebuild overwrites the swapped `dist` before the first sample, so both sides measure the working tree and
every row reads parity. Prove the swap is live first — install a build whose target function throws and check the row
fails. This gives up interleaving, the Environment header and the markers, and leaves `dist` disagreeing with `src`
until the next rebuild.

### Pin the baseline before a rewrite

A rewrite is measured against the engine it replaces, not against the previous run. Before its first commit, run the
contract tier once at the citable profile and keep the run's id:

```bash
BENCH_MODE=full BENCH_TIER=contract pnpm di:bench
```

Read every later run against it with `BENCH_BASELINE=<run id>`; the diff then says `vs baseline <run id>`. Without the
pin, a rewrite that lands over many commits is diffed against itself each time and the line it had to hold is never
drawn. `bench-results/` is git-ignored, so copy the pinned run to `baselines/<run id>/observations.jsonl`, where
`bench:baseline` reads it.

### Measure the floor before you set the threshold

A "must not regress" threshold means something only above the row's own noise. Measure that noise with the harness
itself: put the same build on both sides and run the identical paired procedure. Whatever spread comes back is what that
row cannot distinguish, on this machine, today.

The floor is not uniform. The faster the row, the noisier its ratio, because the work per sample shrinks while the
timer's error does not — and throughput alone does not predict it, so measure it rather than infer it. A threshold
tighter than a row's floor fires on noise about as often as on a regression. Two defences, the first worth more:

- **Ask whether a causal path exists at all.** A row that never executes the changed function cannot have regressed
  because of it, and no amount of re-running turns that into evidence. Name those rows before measuring, not after
  seeing a number you dislike.
- **Set each threshold from that row's measured spread**, not from a round number. A round number encodes how strict you
  feel, not what the instrument can see.

### When the claim is about allocation, count allocations

A throughput row cannot see a few hundred bytes per operation; an allocation change sits far below its floor. An
allocation claim is deterministic, so measure it deterministically: count collections under a fixed young generation,
one child process per shape. The DI suite's `instrument:alloc` does this, and each of its shapes runs the bench row's
own scenario, so its number describes the same work.

Validate a guard by forcing the condition it claims to detect. Two instruments look right and are not:

- **A `heapUsed` delta guarded by `PerformanceObserver({ entryTypes: ["gc"] })`.** The observer does not fire, so the
  guard is vacuous — and a collection inside the window makes the number lower, so the failure reads as a win.
- **`HeapProfiler.startSampling`.** Samples are held weakly, so garbage that dies before `stopSampling` — exactly what
  is under test — is absent. It records nothing unless `HeapProfiler.enable` is posted first, which looks identical to
  "nothing allocated".

`--trace-gc` writes to stdout, not stderr. A pipeline that merges the two hides it, and one that reads the wrong stream
reports a confident zero.

## Comparing two libraries: interleave, and say you did

Run every library on the same scenario before moving to the next, rotating which goes first. The `bench` lane does this
([Two execution shapes](./README.md#two-execution-shapes)) and the report's Environment section names the run order, so
a cross-library figure from it is citable and one from `bench:fast` is not.

A comparison also needs:

- **Each library in its canonical mode.** Forcing a library into another's decorator model measures the adapter.
- **The same profile on both sides.** `--expose-gc` changes what is measured; the report header prints it per library.
- **The same workload, enforced by code.** A suite's `src/fixtures/scenario-parity.ts` holds each scenario's id, group,
  description and batch factor once, and every side imports it — a batch factor that drifts scales `hzPerOp` silently.
- **The same observable outcome.** Every scenario's `sanity()` asserts the work happened. A side that is fast because it
  did less is not a win, so the checks a feature's meaning turns on live in one shared place that every side calls.

## What the harness enforces

- **A median needs at least `MINIMUM_TRIAL_COUNT` trials.** `BENCH_TRIALS` below it is rejected, not restored to the
  default. `BENCH_MODE=fast` runs one trial: a smoke profile, never a citable number.
- **Sub-microsecond work is batched.** `batched(factor, op)` and the scenario's `batch` must agree; the reporter
  multiplies by it. Timing such an operation one at a time measures the timer.
- **One closure per scenario across trials.** Every trial runs the closure `build()` returned before the first, because
  a second closure from the same literal loses V8's function-context specialisation and the trials would time different
  code.
- **Instability is marked**, not hidden: `†` and `‡` ([The report](./README.md#the-report)).

## Interpreting what you get

- **Cite the median and geomean over the suite**, not a row. Averaging many scenarios cancels most per-row noise.
- **Do not cite a `†` row alone.** Above the throughput ceiling a ratio swings between runs of one build.
- **A ratio inside the parity band is parity, not a win.**
- **Check which side of a trade is comparable.** A row with `excludeFromAggregates`, or one no other library implements,
  contributes to no published figure.
- **IQR is within-run stability and is blind to between-run variance.** A row can be among the tightest in two runs that
  disagree with each other.

## Before publishing a figure

- Is it a paired same-build measurement, or an interleaved cross-library one? Say which.
- How many experiments, and what did each read? Publish the spread, not only the median.
- What else did you measure that should not have moved?
- Which profile, trial count and library versions? The report header has all of them; copy them.
- Does the claim survive a re-run tomorrow? If nobody has checked, say so.

## Losses stay published

A page that reports only wins tells a reader nothing about the ones it left out. Where the subject loses, sits at
parity, or is slower by a deliberate trade, the row and the reason belong in `RESULTS.md` beside the wins — and a claim
a better measurement contradicts is retracted in place, not dropped.
