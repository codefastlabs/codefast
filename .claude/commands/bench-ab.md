---
description: Run a controlled A/B benchmark of the subject's working tree against a git ref, with the suite's checks
argument-hint: "<di|tv> <ids> [--base <ref>] [extra flags]"
disable-model-invocation: true
---

Run a controlled A/B benchmark for **$ARGUMENTS** following `.claude/rules/benchmarks.md` and `internal/bench/README.md`
(delegate to `bench-analyst` or run directly):

1. Confirm the target suite (`di` → `@benchmark/di`, `tv` → `@benchmark/tailwind-variants`) and the scenario ids. If
   either is missing, ask and stop.
2. Build workspace packages first (`pnpm build:packages`) so the harness's `dist/` is current.
3. Run `pnpm --filter <suite> bench check` and stop on any failure: a ratio means nothing while a library fails a row.
4. Run `pnpm --filter <suite> bench ab <ids> --base <ref>` (default base `HEAD`), forwarding any extra flags.
5. Report the exact commands, the round count, every round's ratio and the spread, and call a ratio inside its own
   spread noise. Never extrapolate from truncated output. Rewrite `results.json` and `RESULTS.md` only with
   `bench --save`, and only when updating the committed results.
