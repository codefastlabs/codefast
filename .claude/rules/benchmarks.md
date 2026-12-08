---
paths:
  - "benchmarks/**"
  - "internal/benchmark-harness/**"
  - "internal/benchmark-viewer/**"
---

# Benchmarks and measurement discipline

- `benchmarks/*` never use an `index.ts`. A suite run through tsx keeps `src/` flat — one `<group>.ts` per module —
  because tsx reads only the first `#*` candidate; one run on Node's own type stripping (`tv-next`) maps `#*` to the
  single target `./src/*.ts` and may nest folders.
- Follow the measurement method in [internal/benchmark-harness/GUIDE.md](../../internal/benchmark-harness/GUIDE.md).
- Never report a hot-path improvement from a single trial, a cached run, or a stale baseline: rebuild the baseline on
  the same machine and run at least three trials per side (`pnpm di:bench:ab` / `pnpm tv:bench:ab`).
- Never hand-edit `RESULTS.md` ([benchmarks/di/RESULTS.md](../../benchmarks/di/RESULTS.md),
  [benchmarks/tailwind-variants/RESULTS.md](../../benchmarks/tailwind-variants/RESULTS.md)) — regenerate via
  `pnpm bench:report` / `pnpm di:bench:results` / `pnpm tv:bench:results` and verify with `pnpm bench:results:check`,
  `pnpm bench:footprint:check`, and `pnpm bench:parity`.
