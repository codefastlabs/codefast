# `@codefast/di` vs `inversify` · `tsyringe` · `awilix` · `brandi` · `ditox` · `injection-js`

`@codefast/di` is the subject; the other containers are the comparison, each in its own idiom. The suite runs on
[`@internal/bench`](../../internal/bench/README.md).

> **Private benchmark suite.** Never published to npm, and it commits no figures: run it to see where the subject
> stands.

**This is a first-party benchmark** — the same repository owns the library and the harness. Read it as a re-runnable
claim, not a neutral verdict.

## Run it

```bash
pnpm --filter @benchmark/di bench list            # every row, its group, and which libraries implement it
pnpm --filter @benchmark/di bench check           # every row's output agrees with its graph; times nothing
pnpm --filter @benchmark/di bench                 # every library, the default rounds
pnpm --filter @benchmark/di bench --quick         # one short round: a direction, never a figure
pnpm --filter @benchmark/di bench ab --base main  # the working tree against main, a verdict per row
pnpm --filter @benchmark/di bench ab realistic-class --base main
pnpm --filter @benchmark/di bench profile realistic-class  # where the subject spends that row's time
pnpm --filter @benchmark/di bench profile tree --vs inversify  # that row's time on both, side by side
pnpm --filter @benchmark/di bench diff            # the two newest runs, side by side
```

Every command takes `--json`; the [harness README](../../internal/bench/README.md#commands) says what each prints.

## What it measures

Every row is declared once in [`src/scenarios.ts`](./src/scenarios.ts) as a workload — a graph of services from
[`src/fixtures/`](./src/fixtures), each with a lifetime and its dependencies, and what to do with it — and
[`src/workload.ts`](./src/workload.ts) turns a workload into the function each library times, so the loop is the same
code on every side. Each library's child entry in [`src/libraries/`](./src/libraries) only adapts its API to
[`src/library.ts`](./src/library.ts): how it declares a graph's tokens, factories and classes, registers them, resolves
and ends a container. Tokens, classes and decorator metadata are declared outside the timed loop, as an application
declares them at module load. The suite runs on Node's own type stripping, with no loader in the timed process.

Rows fall into groups by where their cost comes from: `resolve` from a container built before timing, `select` an
optional, named or tagged resolve or a binding constrained to one parent, `boot` a container and its registrations per
call, `request` a child container per request, dropped afterwards as every library can, `async` resolves, a `collection`
of members on one token, `lifecycle` hooks — activation, and the end of a container or a request's child — and
`failure`, a token nothing registered or a cycle. Graphs are bound as factories handed their dependencies, and where a
row says so as constructor-injected classes. A row whose digest must show transient instances built afresh and shared
ones reused resolves its entry twice in one call.

A `request` row drops each child, so every library does the same work. Ending one is priced apart, by the `lifecycle`
rows `empty-child-end` and `request-handler-end`, in each library's own idiom, timed until a returned promise settles:
`@codefast/di`'s `disposeAsync()`, `tsyringe`'s and `awilix`'s asynchronous `dispose()`, `ditox`'s synchronous
`removeAll()` and `inversify`'s `unbindAll()`. `brandi` and `injection-js` have no teardown, so they read `—` there
rather than time less work.

Node's type stripping runs no decorators, so a class is decorated the way a compiler lowers it: the legacy decorators of
`inversify`, `tsyringe` and `injection-js` are called on the class and its parameters, and `@codefast/di`'s standard
`@injectable` is called with a metadata object then installed under `Symbol.metadata`, or
`Symbol.for("Symbol.metadata")` where the runtime has none. Dependencies are named with explicit tokens, so no class
needs `design:paramtypes` metadata and none is emitted.

A library reads `—` on a row its public API cannot express: a lifetime per child container, a transient dependency or
collection member under `injection-js`'s per-injector cache, an optional, named or tagged resolve, a binding constrained
to its parent, a collection, an asynchronous resolve, an activation hook, a teardown, or a cycle it does not detect,
overflowing the stack instead.

**Parity.** Every row's digest writes the instances one call returned, numbering each object on first sight, so a shared
singleton reads as a back-reference and a transient one is written out again; a teardown row digests the ids it tore
down, and a failure row whether the library threw its own error. Each row's check compares that digest with the one its
graph resolves to by the lifetimes it declares, so a library that caches a transient, or builds a singleton twice, fails
it. A row with services every call must build afresh — every one where a call builds a container, else the transient
ones and those a request's child owns — checks two calls, and fails when one from the first comes back in the second.
`bench check` also fails when a library's digest differs from the subject's.

**Shapes.** `chain-256` stops at a depth every library resolves, since `inversify`'s planner reports a chain past a
fixed depth as circular. `collection-10` builds ten transient members on every call, since a singleton collection lets a
library return the list it memoised; `collection-cold-10` keeps singleton members, built once in the container each call
creates.

**Left out.** Aliases, rebinding, introspection and modules, which few libraries share or which sit off the startup and
request paths; `accessor` injection, whose syntax Node's type stripping rejects; a factory resolving mid-construction,
since factories here take their dependencies; sweeps of child depth, since `empty-child` and `request-handler` price a
child; and counters for `@codefast/di`'s own engine tiers, which the harness's
[Non-goals](../../internal/bench/DECISIONS.md#charter) rule out. To see which tier a row runs on, `bench profile <id>`
lists the functions its time goes to; `bench ab` on these rows times an engine change.

## Add a row

1. Describe its graph in a fixture under [`src/fixtures/`](./src/fixtures), or reuse one so the new row compares with an
   existing one.
2. Add it to `ROWS` in [`src/scenarios.ts`](./src/scenarios.ts): its group, the workload — what to do with the graph —
   and a `batch` that keeps one sample of the fastest library well above the timer's resolution. A new workload kind is
   a case in [`src/workload.ts`](./src/workload.ts) and, where a library needs a new method, one in
   [`src/library.ts`](./src/library.ts).
3. `bench check --only <ids> --show` prints every library's digest for the row: a library reads `—` where its API cannot
   express it, and `✗` where it fails the graph's check or differs from the subject.

## License

Released under the [MIT License](../../LICENSE).
