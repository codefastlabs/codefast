---
description: Run a controlled A/B benchmark comparison with rebuilt baseline, parity, footprint, and results checks
argument-hint: "<di|tv> [extra args]"
disable-model-invocation: true
---

Run a controlled A/B benchmark for **$ARGUMENTS** following `.claude/rules/benchmarks.md` and
`internal/benchmark-harness/GUIDE.md` (delegate to `bench-analyst` or run directly):

1. Confirm target suite (`di` → `@benchmark/di`, `tv` → `@benchmark/tailwind-variants`). If missing, ask which suite to
   measure and stop.
2. Build workspace packages first (`pnpm build:packages`) so both baseline and candidate run on matching built `dist/`.
3. Rebuild the baseline on the same machine and run at least 3 trials per side (`pnpm di:bench:ab` or
   `pnpm tv:bench:ab`, forwarding any suite flags).
4. Verify output parity (`pnpm bench:parity`), bundle budgets (`pnpm bench:footprint:check`), and results checks
   (`pnpm bench:results:check`).
5. Report exact commands, trial counts, variance, and any regressions or parity/footprint failures without extrapolating
   from truncated output. Only regenerate `RESULTS.md` via the suite's `:results` command when updating committed
   results.
