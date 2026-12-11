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
- Read results from a command's `--json` document, never by parsing its text table; find rows with `bench list`.
- A claim that the subject got faster or slower comes only from `bench ab [<ids>] --base <ref>` and only as its verdict:
  `faster` or `slower` is a finding, `unchanged` is none, and `inconclusive` means rerun with more rounds, never a
  claim. Never draw one from a `--quick` run, a single round, or two separate `bench` runs.
- Explain a losing row with `bench profile <id>` (and `--library <name>` for a competitor) before reading engine code.
- Never hand-edit `RESULTS.md` ([benchmarks/di/RESULTS.md](../../benchmarks/di/RESULTS.md),
  [benchmarks/tv/RESULTS.md](../../benchmarks/tv/RESULTS.md)): `bench --save` rewrites `results.json` and renders it.
  Read the comparison it prints first — a different machine means its absolute numbers do not compare — and leave the
  choice of machine to the maintainer.
- `bench check` (every suite: `pnpm bench:check`) fails on a check, a digest mismatch, a page that is not the render of
  its result, or a committed result that does not cover the suite, so a new row ships with its saved result.
