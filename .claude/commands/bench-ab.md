---
description: Run a controlled A/B benchmark of the subject's working tree against a git ref, with the suite's checks
argument-hint: "<di|tv> [<ids>] [--base <ref>] [extra flags]"
disable-model-invocation: true
---

Run a controlled A/B benchmark for **$ARGUMENTS** following `.claude/rules/benchmarks.md` and `internal/bench/README.md`
(delegate to `bench-analyst` or run directly):

1. Confirm the target suite (`di` → `@benchmark/di`, `tv` → `@benchmark/tv`). If it is missing, ask and stop. Without
   ids, `ab` compares every row; check named ids with `bench list`.
2. Build workspace packages first (`pnpm build:packages`) so the harness's `dist/` is current.
3. Run `pnpm --filter <suite> bench check` and stop on any failure: a ratio means nothing while a library fails a row.
4. Run `pnpm --filter <suite> bench ab [<ids>] --base <ref> --json` (default base `HEAD`), forwarding any extra flags.
5. Report the verdict tally, then every `faster`, `slower` and `inconclusive` row with its ratio and round range, and
   whether the builds were byte-identical. Rerun `inconclusive` rows with `--rounds 10` before calling them either way.
   Rewrite `results.json` and `RESULTS.md` only with `bench --save`, and only when updating the committed results.
