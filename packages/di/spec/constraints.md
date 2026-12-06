# Advanced Constraints

**Mental model.** These helpers are convenience factories for `when()` predicates. Each takes a token, a name, or a
criterion and returns `(ctx: ConstraintContext) => boolean`. Nothing here adds a mechanism: everything an advanced
constraint does, a hand-written `when()` over `ctx.parent` and `ctx.ancestors` could do too.

Where `whenNamed` / `whenTagged` filter statically by slot, advanced constraints inspect **where the binding sits in the
dependency graph at runtime**: which token is the direct parent, which slot of an ancestor is active. The typical use
case is injecting differently depending on the subtree being resolved — for example, `VerboseLogger` when an ancestor is
`DebugModule`, or `SandboxMailer` when some ancestor carries the tag `env=test`.

Advanced constraints are exported from the root `@codefast/di`, and also from the subpath
`@codefast/di/resolution/select/constraints`, which is the same module. There is no `@codefast/di/constraints` alias.

## Token identity

> **Normative.** Every constraint function takes a `Token<unknown> | Constructor` and compares it by identity against
> `ResolutionFrame.token`, the token or class the frame resolves. The display name plays no part in the match
> ([why](../DECISIONS.md#services-are-identified-by-a-branded-token)).

> **Same name, different token.** `token<A>("app:Config")` and `token<B>("app:Config")` are two tokens, and a constraint
> built from one never matches a frame resolving the other — the same rule cycle detection follows by keying on the
> binding rather than its name.

## Type signatures

Ten constraints, each taking configuration parameters and returning a predicate over `ConstraintContext`:

| Constraint                          | Matches when                                                     | With no parent / ancestor |
| ----------------------------------- | ---------------------------------------------------------------- | :-----------------------: |
| `whenParentIs(token)`               | the direct parent is that token                                  |          `false`          |
| `whenNoParentIs(token)`             | the direct parent is **not** that token                          |          `true`           |
| `whenParentNamed(token, name)`      | the direct parent is that token and its slot carries that name   |          `false`          |
| `whenParentTagged(criterion)`       | the parent's slot contains that criterion                        |          `false`          |
| `whenParentTaggedAll(tags)`         | the parent's slot contains **all** the given criteria            |          `false`          |
| `whenAnyAncestorIs(token)`          | at least one ancestor is that token                              |          `false`          |
| `whenNoAncestorIs(token)`           | **no** ancestor is that token                                    |          `true`           |
| `whenAnyAncestorNamed(token, name)` | some ancestor is that token and its slot carries that name       |          `false`          |
| `whenAnyAncestorTagged(criterion)`  | some ancestor carries that criterion                             |          `false`          |
| `whenAnyAncestorTaggedAll(tags)`    | **at least one** ancestor's slot contains **all** given criteria |          `false`          |

The two negative forms return `true` on absence: "no parent is X" is trivially true when there is no parent at all. The
two `…TaggedAll` forms are equivalent to AND-composing several individual criteria. Criteria compare by identity —
equivalent to `Object.is` on `[key, value]` thanks to interning, consistent with slot equality in
[Slots and last-wins](binding.md#slots-and-last-wins--the-exact-definition)
([why](../DECISIONS.md#a-name-is-a-criterion-matched-by-the-one-superset-rule)).

> **Normative — an empty criterion list is rejected.** `whenParentTaggedAll([])` reads literally as "the parent carries
> all of nothing", which is true of every parent — the constraint would silently weaken into "there is some parent",
> while still winning specificity over an unconstrained binding. Both `…TaggedAll` variants throw
> `EmptyTagCriteriaError` right at the call site.

> **Normative — a slot name nobody declares.** A slot name is a bare string, so a name the token does not type — a token
> declaring no `Names`, or the reserved criterion `slotName.of(n)` handed to a `…Tagged` helper — can be a typo that
> produces a constraint that is never true and that nobody reports. `validate` throws `UnreachableConstraintError` when
> the name is not declared where the constraint waits for it: for `whenParentNamed(T, n)` /
> `whenAnyAncestorNamed(T, n)`, on a binding **of `T`** in the container chain; for a reserved criterion in
> `whenParentTagged`, `whenAnyAncestorTagged` or either `…TaggedAll`, on a binding of any token. A criterion of any
> other key records nothing — it is minted from a typed key, so it cannot be a typo. The requirement survives `when()`
> chaining: a composed predicate carries both sides' requirements, so narrowing a helper-built constraint does not hide
> it from `validate`.

> **Exact shape:** `src/resolution/select/constraints.ts`.

## Semantics

`ctx.parent` is the `ResolutionFrame` of the binding directly above in the stack (the binding currently injecting this
token). `ctx.ancestors` is every frame above `ctx.parent`, ordered from the root down to the grandparent — it does not
include `ctx.parent`.

> **Normative — the canonical implementation table.**
>
> | Function                            | Logic                                                                                     |
> | ----------------------------------- | ----------------------------------------------------------------------------------------- |
> | `whenParentIs(token)`               | `ctx.parent !== undefined && ctx.parent.token === token`                                  |
> | `whenNoParentIs(token)`             | `ctx.parent === undefined \|\| ctx.parent.token !== token`                                |
> | `whenAnyAncestorIs(token)`          | `ctx.ancestors.some(f => f.token === token)`                                              |
> | `whenNoAncestorIs(token)`           | `ctx.ancestors.every(f => f.token !== token)`                                             |
> | `whenParentNamed(token, name)`      | `ctx.parent !== undefined && ctx.parent.token === token && ctx.parent.slot.name === name` |
> | `whenAnyAncestorNamed(token, name)` | `ctx.ancestors.some(f => f.token === token && f.slot.name === name)`                      |
> | `whenParentTagged(criterion)`       | `ctx.parent !== undefined && ctx.parent.slot.tags.includes(criterion)`                    |
> | `whenAnyAncestorTagged(criterion)`  | `ctx.ancestors.some(f => f.slot.tags.includes(criterion))`                                |
> | `whenParentTaggedAll(tags)`         | `ctx.parent !== undefined && tags.every(t => ctx.parent.slot.tags.includes(t))`           |
> | `whenAnyAncestorTaggedAll(tags)`    | `ctx.ancestors.some(f => tags.every(t => f.slot.tags.includes(t)))`                       |

> **The named variants read `slot.name`, not `currentResolveOptions`.** `whenParentNamed(Logger, "console")` asks "is
> the parent a `Logger` binding declaring `whenNamed("console")`?" — not "was the parent resolved with the hint
> `{ name: "console" }`?". Those are different questions: a hint-less `resolveAll(Logger)` builds the `"console"`
> binding with no hint naming it, and a hint can reach a binding whose slot records no name — through a default-slot
> alias that forwards it, say.

Criteria are interned, so each `[key, value]` has exactly one object and identity gives the same answer as `Object.is`
on the value ([Tag value comparison](foundation-types.md#tag-value-comparison)).

## Examples

**`whenParentIs` — a verbose logger only when the parent is `DebugService`:**

```ts
import { whenParentIs } from "@codefast/di";

container.bind(Logger).to(ConsoleLogger);
container.bind(Logger).when(whenParentIs(DebugService)).to(VerboseLogger);
```

When `DebugService` asks for `Logger`, the predicate matches and `VerboseLogger` is chosen. Every other service gets
`ConsoleLogger` (the default slot).

> **Make them mutually exclusive.** Both bindings above use predicate-only `when()`. If both predicates are `true`
> during one resolve, the resolver throws `AmbiguousBindingError`. Make the predicates exclude each other — for
> instance, add `.when((ctx) => !whenParentIs(DebugService)(ctx))` to the first binding as the negation.

**`whenAnyAncestorIs` — inject a different config across the whole `TestHarness` subtree:**

```ts
import type { ConstraintContext } from "@codefast/di";
import { whenAnyAncestorIs, whenParentIs } from "@codefast/di";

// `ancestors` excludes the parent, so the harness's own direct dependencies need `whenParentIs` beside it.
const underHarness = (ctx: ConstraintContext): boolean =>
  whenParentIs(TestHarness)(ctx) || whenAnyAncestorIs(TestHarness)(ctx);

container
  .bind(Config)
  .when((ctx) => !underHarness(ctx))
  .toConstantValue(prodConfig);
container.bind(Config).when(underHarness).toConstantValue(testConfig);
```

Any service resolved within the subtree rooted at `TestHarness` — `TestHarness`'s own `Config` included — receives
`testConfig`. Services outside the subtree receive `prodConfig`. `whenAnyAncestorIs(TestHarness)` alone would miss the
harness's direct dependencies, and `whenNoAncestorIs(TestHarness)` would hand them `prodConfig`.

**`whenParentNamed` — a logger that knows which slot of `Database` it serves:**

```ts
import { token, whenParentNamed } from "@codefast/di";

const Database = token<Database, "primary" | "replica">("app:Database");

container.bind(Database).whenNamed("primary").to(PrimaryDatabase).singleton();
container.bind(Database).whenNamed("replica").to(ReplicaDatabase).singleton();

container.bind(Logger).when(whenParentNamed(Database, "primary")).to(PrimaryLogger);

container.bind(Logger).when(whenParentNamed(Database, "replica")).to(ReplicaLogger);
```

When `PrimaryDatabase` is resolved (binding slot `"primary"`), it injects `PrimaryLogger` because the parent frame is a
`Database` binding whose `slot.name` is `"primary"`. The token types the name, so `"primry"` is a compile error.

**`whenAnyAncestorTagged` — pick different infrastructure by environment tag:**

```ts
import { tag, whenAnyAncestorTagged } from "@codefast/di";

const Env = tag<"test" | "prod">("app:env");

// Some ancestor in the chain carries env=test → use the sandbox
container
  .bind(Mailer)
  .when(whenAnyAncestorTagged(Env.of("test")))
  .to(SandboxMailer);

// No ancestor carries env=test → use real SMTP
container
  .bind(Mailer)
  .when((ctx) => !whenAnyAncestorTagged(Env.of("test"))(ctx))
  .to(SmtpMailer);
```

**`whenParentTaggedAll` — inject differently when the parent carries several tags at once:**

```ts
import { tag, whenParentTaggedAll } from "@codefast/di";

const Env = tag<"test" | "prod">("app:env");
const Tier = tag<"basic" | "premium">("app:tier");

// PremiumPlugin is only injected when the parent has BOTH env=prod AND tier=premium
container
  .bind(Plugin)
  .when(whenParentTaggedAll([Env.of("prod"), Tier.of("premium")]))
  .to(PremiumPlugin);

// The default fallback for every other case
container.bind(Plugin).to(BasicPlugin);
```

It answers as `(ctx) => whenParentTagged(Env.of("prod"))(ctx) && whenParentTagged(Tier.of("premium"))(ctx)` does.

## Composability

The constraint functions return `(ctx: ConstraintContext) => boolean`, so they compose naturally with JavaScript
operators:

```ts
import { whenAnyAncestorIs, whenParentIs } from "@codefast/di";

// AND — both conditions must hold
container
  .bind(Logger)
  .when((ctx) => whenParentIs(AuditService)(ctx) && whenAnyAncestorIs(ProductionModule)(ctx))
  .to(AuditVerboseLogger);

// OR — either one is enough
container
  .bind(Logger)
  .when((ctx) => whenParentIs(OrderService)(ctx) || whenParentIs(PaymentService)(ctx))
  .to(OperationsLogger);
```

A constraint is an ordinary function value, so one built once can guard several bindings:

```ts
const isInsideDebugModule = whenAnyAncestorIs(DebugModule);

container.bind(Logger).when(isInsideDebugModule).to(VerboseLogger);
container.bind(Tracer).when(isInsideDebugModule).to(VerboseTracer);
```

## Rules (normative)

The rules in [Constraints](binding.md#constraints--when) apply in full to advanced constraints — these are ordinary
`when()` predicates:

- The predicate must be pure and deterministic — no side effects, no I/O.
- The predicate must not resolve anything. `ConstraintContext` exposes no resolve method, and reaching a container from
  inside a predicate re-enters the selection it is part of.
- Make the predicates mutually exclusive when several bindings of one token use predicate-only `when()`. If ≥ 2
  candidates remain after filtering and the more-specific rule decides nothing, the resolver throws
  `AmbiguousBindingError`.
