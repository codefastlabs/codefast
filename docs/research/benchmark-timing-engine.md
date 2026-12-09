# Timing engine for the rebuilt benchmark harness: tinybench, mitata, or a self-written loop

**Status:** Adopt (reviewed 2026-12-09) — a self-written measuring loop; neither tinybench nor mitata as the engine.

- A batched loop is all the new design needs from an engine, and our own copy is small: one compiled loop that times
  whole batches of calls to one closure with `process.hrtime.bigint()`, as many batches as warmup shows a sample needs
  to last a minimum duration, and returns time per call for each sample. Rounds, medians and spread live in the harness,
  not in the engine. [source]
- Owning the loop is also what let the harness fix its own noise: samples long enough to swamp jitter, and every
  scenario warmed before any is sampled, so a row's state does not depend on the shuffled order. Neither library exposes
  that split. [source] [measured]
- tinybench times one call per sample. Sub-µs rows would still need a batching wrapper, an explicit `timestampProvider`,
  and a large API we barely use. Its default timer is `performance.now()`, and its throughput mean is a mean of
  per-sample reciprocals. [source] [measured]
- mitata batches by itself and unrolls the batch, but its generated loop is not private to one measurement: V8 shares
  feedback between functions compiled from identical source, so every `measure()` call with the same options shares one
  `$fn()` call site. It has had no commit for about 22 months, and its defaults have hazards we would have to turn off,
  among them a batch size picked from a cold first call. [source] [measured]
- On the shapes probed, a loop of about 25 lines agreed with mitata and with batched tinybench, within the spread
  between processes. A per-loop serial in the compiled source is what keeps each scenario's call site its own.
  [measured]

## Question and constraints

Which engine should time each scenario in the smaller harness that replaces `internal/benchmark-harness`? The new design
runs one subprocess per library under its own tsconfig, interleaves the libraries over several rounds, reduces each
scenario to its median ops/s plus a spread, and writes one JSON file and one markdown file. It has no viewer and no
subprocess per scenario. The measurement rules it has to keep are in
[GUIDE.md](https://github.com/codefastlabs/codefast/blob/069824f4c/internal/benchmark-harness/GUIDE.md#what-the-harness-enforces):

- batch sub-microsecond work
- reuse one closure per scenario across trials
- take the median of several trials
- run a collection between trials, never inside a sample

## What each engine does in its timed window

**tinybench 6.2.5.** In the run loop, `Task.#_` reads the timestamp provider before and after a single
`this.#i.call(this)`. Each sample is that one call. [source] When `timestampProvider` is unset, the provider resolves to
`performanceNow`, and only `"auto"` or `"hrtimeNow"` selects `process.hrtime.bigint`. [source] `subtractTimerOverhead`
subtracts a timer cost estimated once, clamps negative samples at zero, and is off by default. [docs] The `time` budget
adds up the measured sample durations, not wall time. So an unbatched sub-µs task spends most of its wall time outside
the timed window and overruns its budget several times over. [source] [measured] Every task in a `Bench` goes through
the same `Task.#_` call site. [source] Throughput is `1000 / sample` per sample, so `throughput.mean` (the figure the
current harness reports) weights fast samples upward, while `throughput.p50` and `latency.p50` do not. [source] The
statistics include mean, p50, p75, p99, p995, p999, min, max, sd, variance, mad, aad, sem, moe and rme.
`retainSamples: true` exposes the samples, sorted. [docs]

**mitata 1.0.34.** `measure(fn, opts)` makes a first call and up to `warmup_samples` (default 2) more. If a call takes
at most `batch_threshold` (`65_536` ns), each sample runs `batch_samples` (default 4096) calls, unrolled `batch_unroll`
(default 4) times. The loop body is a fresh `new AsyncFunction(...)` for each `measure()` call, but its source text
depends only on the options and on whether the call is async or batched, never on `fn`. [source] Two loops compiled from
the same text share one `SharedFunctionInfo` and one feedback vector, so the `$fn()` call site goes generic once a
second closure runs through it (see [Measurements](#measurements)). [measured] The timer is `performance.now()` scaled
to ns. [source] Sampling stops once there are `min_samples` (default 12) samples and `min_cpu_time` (default 642 ms of
measured time) has passed. The samples are then sorted, the two lowest and two highest are dropped, and percentiles are
read by truncated index with no interpolation. The result is
`{ samples, min, max, avg, p25, p50, p75, p99, p999, ticks }` in ns per call. [source] Returned Promises are awaited
inside the timed loop. `do_not_optimize(v)` is exported. [source] Hazards found in the source and confirmed by
measurement:

- Without `--expose-gc`, the default `gc` option allocates a 1 GiB `Uint8Array` before every measurement. A probe of
  five measurements took RSS to about 1.1 GiB. `gc: false` avoids it. [source] [measured]
- `defaults(opts)` writes into the options object you pass in, so each call needs a fresh object. [source] [measured]
- Batching runs 4096 calls per sample whenever one call takes up to `65_536` ns, and needs at least 12 samples. An op of
  about `8 µs` took several times its 50 ms budget. A call near the threshold would take seconds. A smaller
  `batch_samples` fixed it. [measured]
- The batch decision comes from one cold first call. Two libraries whose ops fall on either side of a threshold get
  different methods on the same row. [source] [inference]
- The shared call site above: rows measured in one process share feedback unless their options differ. [measured]

**Self-written.** A loop compiled with `new Function` for each scenario runs the closure a given number of times, not
unrolled, between two `process.hrtime.bigint()` reads, and returns the elapsed nanoseconds; the caller divides by that
count. The count is the scenario's `batch` times a batches-per-sample factor that warmup sets, so a sample lasts at
least `MIN_SAMPLE_NS`. The compiled source starts with a comment carrying a per-loop serial, so no two loops share
feedback. [source] [measured]

## Measurements

Each engine ran in its own process (`node --expose-gc bench.mjs <engine> 5` in a scratch directory outside the repo) on
Node v26.1.0, Darwin, under the same load. Each run did 5 rounds of 3 closures, with a 50 ms budget per measurement and
a collection between rounds. The figure shown is the median of the 5 round medians, and the spread is (max − min) /
median across rounds. Batched variants use a batch of 1000 (`tb-batched`, `self`) or 4096 (`self-gen`, mitata auto).

```text
engine      scenario        ns/op (process A / B)   round spread A / B   wall per measurement
tb-raw      map-get         41.00 / 42.00            0.0% / 2.4%          ~320 ms (budget 50)
tb-raw      resolve-chain   42.00 / 42.00            2.4% / 2.4%          ~270-290 ms
tb-raw      build-50        333 / 333                12.3% / 12.3%        ~80 ms
tb-batched  map-get          6.17 / 6.33             43.9% / 33.6%        ~62 ms
tb-batched  resolve-chain   12.88 / 13.46            1.0% / 0.9%          ~61 ms
tb-batched  build-50        332 / 334                10.2% / 9.1%         ~61 ms
mitata      map-get          2.78 / 3.84 / 4.11 / 2.79   0.0-5.3%         ~52 ms
mitata      resolve-chain   12.98 / 12.44 / 12.95 / 13.08  0.4-3.8%       ~51 ms
mitata      build-50        316 / 314 / 330 / 316    4.6-5.0%             ~51 ms
self        map-get          5.88 / 5.08             31.9% / 36.9%        ~71 ms
self        resolve-chain   13.25 / 13.21            3.5% / 1.9%          ~71 ms
self        build-50        333 / 332                9.8% / 8.7%          ~70 ms
self-gen    map-get          4.83 / 4.82             41.0% / 44.7%        ~70 ms
self-gen    resolve-chain   12.34 / 12.51            5.3% / 3.8%          ~70 ms
self-gen    build-50        337 / 337                8.7% / 10.9%         ~72 ms
mitata, 8 µs op, defaults (batch 4096): 12 samples, 375 ms wall; batch_samples 64: 97 samples, 52 ms wall
mitata without --expose-gc, default gc option: RSS 1131 MiB; with gc: false under --expose-gc: RSS 180 MiB
```

What this shows:

- Unbatched tinybench measures its timer. It reads the same value for a Map lookup as for a factory chain. GUIDE's
  batching rule still holds with tinybench. [measured]
- From the resolve-sized row up, all batched engines agree within each other's spread. For the larger row, mitata's
  median is slightly lower in three of four processes. [measured]
- The Map lookup sits at the loop-overhead floor in every engine. mitata's round spread there is tight inside one
  process, but its value moves widely between processes. Between-process spread is what the one-subprocess-per-library
  design averages over, so mitata's tight in-process spread at the floor is not extra accuracy. No engine subtracts the
  empty loop's cost, so a constant floor narrows cross-library ratios on the fastest rows. [measured] [inference]
- The `mitata` and `self-gen` rows above ran their three closures through loops compiled from identical source, so they
  shared one call site; the floor row's figures there include that cost. [source] [inference]
- Two processes per engine and three shapes are a probe, not a benchmark. The DI and tv scenarios themselves were not
  run. [measured]

A second probe checked call-site sharing directly. `probe.mjs` compiles two loops with `new Function`, runs one with a
closure many times and the other once with a different closure, and prints both with `%DebugPrint` under
`--allow-natives-syntax`. `probe2.mjs` does the same with two `new AsyncFunction` bodies of identical text, as mitata
builds them. `probe3.mjs` times five trivial closures, each through its own compiled loop, in one process, three
processes per mode. <!-- codefast-allow-docs: method of the probe3.mjs scratch measurement --> Each figure is the median
of 300 samples of batch 1000, in ns/op:

```text
probe.mjs, identical source:   both loops share one SharedFunctionInfo and feedback vector; call slot GENERIC
probe.mjs, serial comment:     two SharedFunctionInfos; the first loop's call slot stays MONOMORPHIC
probe2.mjs (mitata's shape):   both loops share one SharedFunctionInfo and feedback vector; call slot GENERIC
probe3.mjs, identical source:  5.46 4.17 4.25 4.13 4.08 | 5.21 4.13 4.29 4.08 4.08 | 4.96 4.33 4.50 4.33 4.25
probe3.mjs, serial comment:    5.42 1.13 1.17 1.13 1.42 | 5.29 1.13 1.17 1.13 1.42 | 5.21 1.13 1.17 1.13 1.42
```

- V8 caches a compiled function by its source text, and a cache hit reuses the feedback, so closures compiled from
  identical text share call-site feedback even though each `new Function` call returns a new function. [measured]
  [inference]
- With shared source, every row after the first runs several times slower at the floor in this probe; the first row is
  unaffected, so the cost lands on whichever rows a shuffle puts later. A per-loop comment serial removes it. [measured]

## Comparison

| Criterion                | tinybench 6.2.5                                            | mitata 1.0.34                                                                                         | Self-written                                                         |
| ------------------------ | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Sub-µs                   | One call per sample; needs a batching wrapper [source]     | Auto-batch, unrolled; loop shared by every call with the same options [source] [measured]             | Whole batches to a minimum sample length set in warmup; own loop     |
| Timer                    | `performance.now` unless `hrtimeNow` is set [source]       | `performance.now` × 1e6 [source]                                                                      | `process.hrtime.bigint` [source]                                     |
| Overhead subtraction     | Optional constant timer cost, clamps at 0 [docs]           | None [source]                                                                                         | None [source]                                                        |
| DCE guard                | None; closures must write a sink [source]                  | `do_not_optimize` [source]                                                                            | The loop writes each result to a module sink [source]                |
| Warmup / GC              | `warmupTime`/`warmupIterations`; no GC handling [docs]     | 2 warmup calls; `gc()` before each measure, 1 GiB fallback [source]                                   | All rows warmed by time first; `gc()` before each; fresh child/round |
| Statistics / raw samples | Full set; sorted samples with `retainSamples` [docs]       | Percentiles, avg; sorted, trimmed samples [source]                                                    | Raw samples in time order; harness takes medians and range/median    |
| Programmatic, child-safe | `new Bench` + `add` + `run`; event API [docs]              | `measure()` returns stats, prints nothing [source]                                                    | Plain function [source]                                              |
| ESM / Node 24 / TS 7     | ESM, `engines >=20`, types check under TS 7.0.2 [measured] | ESM, no `engines`/`exports`, types check under TS 7.0.2 [measured]                                    | Ours                                                                 |
| Maintenance              | Releases about weekly; last commit 2026-12-07 [docs]       | Last release 2025-02-04, last commit 2025-02-17; open "Is this project abandoned?" issue (#76) [docs] | Ours                                                                 |
| Weight / licence         | 0 dependencies, about 95 kB unpacked, MIT [measured]       | 0 dependencies, about 135 kB unpacked (includes a C++ header), MIT [measured]                         | 0                                                                    |

## Specific API

What was built is decided in
[The harness owns its timing loop](../../internal/bench/DECISIONS.md#the-harness-owns-its-timing-loop) and implemented
in `internal/bench/src/measure.ts`, `child.ts`, `report.ts`, `result.ts` and `stats.ts`; this section records only how
it lines up with the findings above. [source]

- `createTimer(run, batch)` returns `{ warm, sample }`. `sample` returns a `Float64Array` of nanoseconds per call in
  time order. It serves sync and async scenarios: a closure whose first call returns a thenable gets a loop that awaits
  every call, so each call also pays a microtask turn, as tinybench documents for its own async tasks. [source]
- A sample is whole batches of the scenario's `batch`, repeated until it lasts `MIN_SAMPLE_NS` (`100_000` ns). `warm`
  keeps the fastest sample it saw and sets the batch count from it, never below one batch, so a faster library takes
  more calls per sample than a slower one. [source]
- The loop is not unrolled; nothing in the probe showed unrolling to matter beyond the spread between processes.
  [measured] [inference]
- Each loop is compiled with a serial comment, per the call-site finding above. [source]
- The child builds and checks every selected scenario, then warms every one, and only then samples each in turn, with
  `gc()` (under `--expose-gc`) before each sample run. It converts samples to ops/s. A cell's figure is the median over
  rounds of each round's median sample, and its spread is the range of those round medians over their median. Each round
  is a fresh child, per
  [One subprocess per library per round](../../internal/bench/DECISIONS.md#one-subprocess-per-library-per-round).
  [source]
- The report marks a ratio with † when either side's spread, as printed, exceeds `NOISY_SPREAD` (±20%), so it reads as a
  direction rather than a figure. [source]

### Why a warmup-derived sample length is not mitata's cold-call batch

Both pick a per-library number of calls, but they differ in what the number can change: [source] [inference]

- **Only the call count varies.** mitata's cold first call decides the method: below `batch_threshold` a sample is a
  4096-call unrolled batch, above it one call per sample, so two libraries on one row can be timed by different loops.
  Here every library on a row is timed in whole batches of the same scenario `batch`; warmup only decides how many.
- **Every call runs through the same compiled loop.** The per-scenario loop, its call site and its sink write are the
  same whatever the count, so a time per call compares across libraries, as the decision's Consequences state.
- **The fixed cost per sample is small.** Two `hrtime` reads, one loop entry and one division sit against at least
  `MIN_SAMPLE_NS` of calls, so a library taking fewer calls per sample does not carry a larger share of overhead. A cold
  call measures an unoptimised path, while the fastest warm sample measures the path that is timed.

### Why warming every scenario first removes the order dependence

A library's scenarios share its code: a resolver, a class merger, a cache. Warmed and sampled one at a time, a row timed
early meets that code tuned for only the rows before it, and a later row may find it deoptimised or polymorphic from
shapes another row introduced. With a shuffled order per round, which state a row meets changes from round to round, and
that shows up as spread across rounds, not inside one. Warming every scenario before sampling any lets the shared code
see every row's shapes first, so each row is sampled in the same settled state whatever its position. [source]
[inference]

The evidence for the change: [measured]

- A bench-analyst session found DI hot rows at ±40–66% across rounds under the fixed-batch, warm-then-sample-each loop,
  and ±2–13% for the same rows run alone; the tailwind-variants suite (then `tv-next`) went from at most ±23% to at most
  ±11%. Those runs were not repeated for this note.
- `pnpm --filter @benchmark/tv-next bench` (now `@benchmark/tailwind-variants`; default profile, 6 rounds, no `--save`)
  on the working tree at `1582907f8`: the largest round spread was ±8% for `@codefast/tv` and ±17% for each competitor,
  with no † mark. One run, one machine (Apple M3 Max, Node v26.1.0).
- `--quick` takes one round, so it shows no spread and cannot test this.

Risks that stay with the harness, each testable:

- **Call-site sharing.** The serial depends on V8 keying its compilation cache on source text. A test that compiles two
  loops and checks they are distinct functions does not catch a shared feedback vector; only a natives-syntax probe like
  `probe.mjs` does. [measured] [inference]
- **The `BigInt` subtraction.** It sits outside the timed window, so its cost does not enter a sample. [source]
- **Optimiser behaviour.** A V8 or Node major can change how the loop is optimised. The same is true of either library.
- **Lint.** `typescript/no-implied-eval`, a type-aware rule in the enabled `correctness` category, fires on the
  `new Function` call; `measure.ts` keeps it with a line disable comment, which `reportUnusedDisableDirectives` would
  flag if the rule stopped firing. [measured] [source]
- **No outside validation.** Nobody outside the repo validates the loop. The mitigation is to cross-check it against
  mitata once (with distinct options per call, or one process per row) before the first published figure. [inference]

If the owner would rather not own the loop, the fallback is mitata pinned exactly at `1.0.34`, called as
`measure(closure, { gc: false, min_cpu_time: <ns>, batch_samples: <n>, batch_threshold: <ns>, min_samples: <n> })` with
a fresh options object each time. That gives up the shared batch unit and the warm-all-then-sample order, shares one
call site across rows, and depends on an inactive repository.

## Sources

- Root-level commands: `node --version` (v26.1.0); `npm view tinybench version` (6.2.5) and `npm view mitata version`
  (1.0.34), with `time`, `license`, `engines`, `exports` and `dist.unpackedSize`.
- `pnpm-workspace.yaml` catalog: `tinybench: ^6.2.4`, installed `node_modules/.pnpm/tinybench@6.2.4`;
  `typescript: ^7.0.2`.
- `npm pack tinybench@6.2.5`: `dist/index.js` (`Task.#_`, `#m`, `#b`, timestamp providers) and `dist/index.d.ts`
  (`BenchOptions`, `FnOptions`, `Statistics`).
- `npm pack mitata@1.0.34`: `src/lib.mjs` (`fn`, `defaults`, `gc`, `now`, `measure`, the generated loop source),
  `src/lib.d.mts`, `src/main.mjs`.
- <https://github.com/tinylibs/tinybench> at `54fcca159` (2026-12-07); release notes
  <https://github.com/tinylibs/tinybench/releases/tag/v6.2.5> and `v6.2.0`; open issues list.
- <https://github.com/evanwashere/mitata> at `8a956d3fa` (2025-02-17, still the latest commit); issues
  <https://github.com/evanwashere/mitata/issues/76> and `#70`; open issues list.
- [internal/benchmark-harness/GUIDE.md](https://github.com/codefastlabs/codefast/blob/069824f4c/internal/benchmark-harness/GUIDE.md),
  [README.md](https://github.com/codefastlabs/codefast/blob/069824f4c/internal/benchmark-harness/README.md),
  [DECISIONS.md](https://github.com/codefastlabs/codefast/blob/069824f4c/internal/benchmark-harness/DECISIONS.md), and
  `src/child/create-run-all-trials.ts`, as of `069824f4c` (the package is since deleted).
- [internal/bench/DECISIONS.md](../../internal/bench/DECISIONS.md) and
  `internal/bench/src/{measure,child,report,result,stats}.ts` in the working tree on top of `1582907f8` (branch
  `feat/bench-rebuild`), and a `pnpm --filter @benchmark/tv-next bench` run (now `@benchmark/tailwind-variants`; default
  and `--quick`) on it.
- `oxlint.config.ts` and `pnpm exec oxlint` 1.95.0: clean on `measure.ts`; on a scratch copy without the disable
  comment, `typescript(no-implied-eval)` fires at the `new Function` call.
- Scratch probes (outside the repo): `bench.mjs` (engines `tb-raw`, `tb-batched`, `mitata`, `self`, `self-gen`),
  `gcprobe.mjs`, `slow.mjs`, `probe.mjs`, `probe2.mjs` and `probe3.mjs` (`node --allow-natives-syntax`, Node v26.1.0),
  and a `tsc -p` type-check of both libraries under TypeScript 7.0.2 with `exactOptionalPropertyTypes`.

## Revisit when

- mitata gets a new release or a maintained fork that fixes the `gc` fallback, stops mutating options, accepts a
  caller-set batch (`#70`, divisor), and keeps each measurement's loop to itself. That would make it the low-code
  choice.
- tinybench adds batched or unrolled sampling, or a per-task generated loop. The `#748`/`tinybench/each` work does
  neither.
- A V8 or Node major changes how compiled functions share feedback, so the serial is no longer needed or no longer
  enough; rerun `probe.mjs`.
- A cross-check shows the self-written loop disagreeing with mitata beyond the spread between processes on a DI or tv
  row.
- A run under the current loop shows rows marked † that read tight when run alone, which would mean the order dependence
  is back; rerun the row alone and in a full run to compare.
