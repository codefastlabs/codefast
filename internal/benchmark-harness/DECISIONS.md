# Decisions — `@internal/benchmark-harness`

## Charter

**Problem.** Every `benchmarks/*` suite compares an `@codefast/*` package against upstream libraries, and a number from
such a comparison is only worth citing if each library ran in its own idiom, drift could not favour one side, and the
figure can be re-read from the repository.

**Goals.**

- One subprocess per library, under its own tsconfig, so no two libraries share a heap or an idiom.
- Cross-library ratios that are order-independent, from isolated runs with the libraries interleaved.
- One report that carries its own caveats: markers on cells a reader should not cite, counted in the summary.
- Environment keys that throw on anything they do not recognise instead of measuring something else.
- Every published figure generated from a run committed to the repository.

**Non-goals.**

- Publishing to npm: the harness serves the suites in this repository only.
- A neutral verdict: the suites are first-party benchmarks, a re-runnable claim rather than an independent ruling.

## Persist only the raw observations

**Status:** Accepted

**Context.** A run's `report.md` is a render of its comparison document, and the document is an aggregation of the
per-trial rows; storing all three duplicates data, and only the per-trial rows carry the IQR the history view needs.

**Decision.** A run writes exactly one file, `observations.jsonl`. The comparison document and the markdown report are
derived on demand — by a suite's `bench:report` and by the viewer's download — from one shared function.

**Consequences.** Nothing aggregated is stored beside the trials, so a report can be derived for any slice of the run
space. A consumer that wants a report has to derive it.

## One `latest.json` pointer per run configuration

**Status:** Accepted

**Context.** A run diff only compares runs of the same configuration, and a pass of another configuration must not
displace its target.

**Decision.** `bench-results/latest.json` maps each run configuration — shape, profile, trial count — to `{ runId }` of
its newest whole-suite run. No run data is copied.

**Consequences.** Resolving the latest run costs one extra read. A narrowed run never moves a pointer.

## Every observation carries its run configuration

**Status:** Accepted

**Context.** A smoke run and an isolated full-profile run of the same scenario are not comparable, and a time series
that mixes them plots a swing that is not the library's.

**Decision.** Every JSONL row is stamped with `isolated`, `mode` and `trialCount`. The viewer partitions history by
configuration as it does by environment, and a report derived from disk records the configuration the run used.

**Consequences.** The series identity is environment × configuration; a row without the stamp is not read.

## Intra-library comparison is declared per scenario

**Status:** Accepted

**Context.** Comparing two configurations of one library — with and without a merge step, cached and uncached — needs a
baseline and a ratio, not an overlay on one chart.

**Decision.** A scenario declares `comparesWithin: "<baseline scenario id>"`. The comparison computes each library's
ratio of the row to its baseline with the same ratio and reliability machinery as the cross-library axis.

**Consequences.** The baseline is explicit rather than inferred from `group`. An intra-library ratio is citable under
the same conditions as a cross-library one.

## `bench:report` lives in the shared harness

**Status:** Accepted

**Context.** Deriving reports on demand needs the same derivation in every suite and in the viewer.

**Decision.** Run resolution, observation parsing, `buildComparisonDocument` and `renderComparisonMarkdownReport` live
in the harness. Each suite exposes them as a `bench:report [run]` script, alongside `bench:list` and `bench:serve`,
whose only suite-specific part is its comparison assembly.

**Consequences.** A report from `bench:report` and one downloaded from the viewer come from the same functions.

## License

Released under the [MIT License](../../LICENSE).
