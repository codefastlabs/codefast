---
paths:
  - "benchmarks/**"
  - "internal/bench/**"
---

# Benchmarks and measurement discipline

- Every suite runs on [`@internal/bench`](../../internal/bench/README.md), whose README is the measurement method and
  whose [DECISIONS.md](../../internal/bench/DECISIONS.md) is why; a suite runs on Node's own type stripping, maps `#*`
  to the single target `./src/*.ts`, may nest folders under `src/`, and never has an `index.ts`.
- Run a suite through its own `bench` script (`pnpm --filter @benchmark/di bench …`) after `pnpm build:packages`, which
  builds the harness's `dist/`; `bench` rebuilds the subject itself.
- Never report a hot-path improvement from a `--quick` run, a single round or two separate `bench` runs: compare the
  builds with `bench ab <ids> --base <ref>`, which alternates them per round, and read the ratio against the spread of
  its own rounds.
- Never hand-edit `RESULTS.md` ([benchmarks/di/RESULTS.md](../../benchmarks/di/RESULTS.md),
  [benchmarks/tailwind-variants/RESULTS.md](../../benchmarks/tailwind-variants/RESULTS.md)): `bench --save` rewrites
  `results.json` and renders it, and `bench check` (every suite: `pnpm bench:check`) fails on a check, a digest mismatch
  or a page that is not the render of its result.
