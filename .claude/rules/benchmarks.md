---
paths:
  - "benchmarks/**"
  - "internal/bench/**"
---

# Benchmarks and measurement discipline

- Every suite runs on [`@internal/bench`](../../internal/bench/README.md), whose README is the measurement method and
  the command reference, and whose [DECISIONS.md](../../internal/bench/DECISIONS.md) is why; a suite runs on Node's own
  type stripping, maps `#*` to the single target `./src/*.ts`, may nest folders under `src/`, and never has an
  `index.ts`.
- Run a suite through its own `bench` script (`pnpm --filter @benchmark/di bench …`) after `pnpm build:packages`, which
  builds the harness's `dist/`; every command that runs the subject rebuilds it first.
- Start with `bench list`: it names the rows and estimates each command's duration. Give a longer command that timeout,
  or run it in the background.
- Read results from a command's `--json` document, never by parsing its text table. A run's `summary[].behind` lists
  where the subject loses. A row compares like work on every library; one that can only do less reads `—`.
- A claim that the subject got faster or slower comes only from `bench ab [<ids>] --base <ref>` and only as its verdict:
  `faster` or `slower` is a finding, `unchanged` is none, and `inconclusive` means rerun with more rounds, never a
  claim. Never draw one from a `--quick` run, a single round, or two separate `bench` runs.
- Explain a losing row with `bench profile <id> --vs <competitor>` before reading engine code. Read each side's origin
  shares first: a large `suite` share points at the adapter, so check it in the raw profile before blaming a library.
- No suite commits a figure: to learn where the subject stands, run `bench --json` on the machine at hand. Compare two
  runs with `bench diff`, and name any machine or runtime change it reports before reading its ratios.
- `bench check` (every suite: `pnpm bench:check`) fails on a check or a digest that differs from the subject's.
