# `@codefast/tv` vs `tailwind-variants` · `class-variance-authority`

`@codefast/tv` is the subject; `tailwind-variants` is the API it replaces, and `class-variance-authority` the
smaller-surface alternative. The suite runs on [`@internal/bench`](../../internal/bench/README.md).

> **Private benchmark suite.** Never published to npm, and it commits no figures: run it to see where the subject
> stands.

**This is a first-party benchmark** — the same repository owns the library and the harness. Read it as a re-runnable
claim, not a neutral verdict.

## Run it

```bash
pnpm --filter @benchmark/tv bench list            # every row, its group, and which libraries implement it
pnpm --filter @benchmark/tv bench check           # every row's output agrees across libraries; times nothing
pnpm --filter @benchmark/tv bench                 # every library, the default rounds
pnpm --filter @benchmark/tv bench --quick         # one short round: a direction, never a figure
pnpm --filter @benchmark/tv bench ab --base main  # the working tree against main, a verdict per row
pnpm --filter @benchmark/tv bench ab simple-with-merge --base main
pnpm --filter @benchmark/tv bench profile simple-with-merge  # where the subject spends that row's time
pnpm --filter @benchmark/tv bench profile simple-with-merge --vs tailwind-variants  # that row's time on both
pnpm --filter @benchmark/tv bench diff            # the two newest runs, side by side
```

Every command takes `--json`; the [harness README](../../internal/bench/README.md#commands) says what each prints.

## What it measures

Every row is declared once in [`src/scenarios.ts`](./src/scenarios.ts) as a workload — a configuration from
[`src/fixtures/`](./src/fixtures) and the calls one pass renders — and [`src/workload.ts`](./src/workload.ts) turns a
workload into the function each library times, so the loop is the same code on every side. Each library's child entry in
[`src/libraries/`](./src/libraries) only adapts its API to [`src/library.ts`](./src/library.ts). One timed call renders
one pass, with a fresh props object per render as a component makes on every render. The suite runs on Node's own type
stripping, with no loader in the timed process.

Rows fall into four groups by where their cost comes from: `flat` and `slots` resolve a configuration, `composition`
renders through a resolver built from another before timing (`extends`, and `create-tv`, which renders the `simple`
button through the factory so the pair prices the factory alone), and `call-site` prices what each render passes in —
`cn()`, a caller's `className`, a slot's own `className`, a long stream of distinct table cells, and a `className` no
earlier call passed. Configuration rows run twice, merging and not, so the cost of the merge reads off the pair;
`call-site` rows merge only.

`class-variance-authority` has no slots, no extends and no factory, so it runs the flat rows and `cn` and reads `—` on
the rest; where a row merges, it calls `tailwind-merge` after `cva()`.

**Parity.** Every row's digest is each render's class tokens, deduplicated and sorted; a row whose passes differ —
`data-cells` walking its stream, `unique-class` minting classNames — digests enough passes to cover them. `bench check`
fails when a library's digest differs from the subject's, and a bench run drops that library's cell, so a ratio never
compares different output.

## Add a row

1. Put its configuration and calls in a fixture under [`src/fixtures/`](./src/fixtures), or reuse one so the new row
   compares with an existing one.
2. Add it to `ROWS` in [`src/scenarios.ts`](./src/scenarios.ts) with the workload kind it renders; a configuration row
   goes through `paired()`, so it runs merging and not. A new workload kind is a case in
   [`src/workload.ts`](./src/workload.ts) and, where a library needs a new method, one in
   [`src/library.ts`](./src/library.ts).
3. `bench check --only <ids> --show` prints every library's output for the row: a library reads `—` where it cannot
   express it, and `✗` where its output differs from the subject's.

## License

Released under the [MIT License](../../LICENSE).
