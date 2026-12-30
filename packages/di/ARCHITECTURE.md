# Architecture — `@codefast/di`

The engine's internal shape and the invariants it depends on, each with the test that pins it. What a shape costs is
measured by [`benchmarks/di`](../../benchmarks/di/README.md), never stated here.

## Overview

You register **bindings** (a token → how to build its value) into a **registry**, and you **resolve** a token to get a
value. Containers form a parent chain; a child that does not own a token asks its parent. The value-building work lives
in one engine class, `DependencyResolver`, which has a synchronous pipeline and an asynchronous one.

A single `container.resolve(token)` goes through these steps:

1. **Find** the binding. A small cache answers the common case; otherwise the registry's indexes and the container chain
   are consulted.
2. **Select** among candidates when a token has several bindings, using the request's criteria and any `when()`
   predicates.
3. **Dispatch** on the binding's kind and scope: a constant is returned, a cached singleton is read off the binding, a
   factory is called, a class is constructed.
4. **Build dependencies** for a class or a `toResolved` descriptor. A static subgraph is compiled once into a plan;
   anything the compiler cannot see through re-enters the interpreted resolver.
5. **Guard against cycles**, using the fact that synchronous code runs on one call stack.
6. **Run activation hooks** if the binding or container has any, then return the value.

Four ideas hold the design together:

- **One binding shape, one owner.** Every binding is built at one construction site and belongs to exactly one
  container, so caches and singleton slots live on the binding itself.
- **Two dependency sources, one slot shape.** A constructor parameter and a `toResolved` descriptor are the same
  structure to the engine, so every rule about dependencies exists once.
- **Fast lanes share semantics with the full path.** A fast lane may answer sooner, never differently. The matching
  rules exist in one place, and the fast lanes call them.
- **Cycle detection follows the call stack.** On one synchronous call stack, a flag is the ancestor chain. After an
  `await`, ancestors are carried explicitly.

**V8 terms used below.** Every object has a **hidden class** describing its property layout; a property read that sees
one hidden class is **monomorphic**, one that sees many is **megamorphic** and falls back to generic lookup. The
per-site record of shapes seen is the read's **type feedback**. A long-lived object moves to **old space**, where every
pointer store pays a **write barrier**. Small hot functions are **inlined** into their callers until the caller's inline
budget runs out; a function under V8's small-function bytecode size is inlined regardless of the budget.

## Layered architecture

Dependencies point downward only. An upward **value** import is a violation; a type-only one erases at build time.
`pnpm cli:audit:layers` holds the order, from this package's `audit.layers` entry in
[`codefast.config.js`](../../codefast.config.js).

```
container/             Container, fluent binding chain, the functions over a container ← the public surface
  ↓
introspection/         inspector, explain, validation, dependency graph, diagnostics, adapters
  ↓
resolution/            DependencyResolver + its collaborators                       ← the engine
  ↓
lifecycle/             LifecycleManager, ScopeManager                               ← per-container state
ambient-container.ts   the container an @inject accessor reads
decorators/            @injectable, @inject, lifecycle decorators
  ↓
metadata/              the reader port, its default reader, a foreign reader's verification
  ↓
core/                  token, types, tag, binding and its chain contract, registry, module   ← the model
errors.ts              the taxonomy
injection/             the dependency slot every dependency normalises to, and its descriptor
```

- **`core/`, `errors.ts`, `injection/`** are the model: what a token, binding, registry and dependency _are_.
  `injection/` is the one shape both dependency sources normalise to, so the model reads a dependency without reaching
  up into `decorators/`. `errors.ts` holds no hot code: an error's message is built at its throw site.
- **`metadata/`** is the port the engine reads a class through: the `MetadataReader` interface, the default reader over
  `Symbol.metadata`, and the verification a foreign reader's answers pass once. Nothing in it knows the engine.
- **`lifecycle/`, `ambient-container.ts` and `decorators/`** hold per-container state, the "current container" an
  `@inject` accessor reads, and the decorators that write metadata. The engine and the decorator both depend on
  `ambient-container.ts` and neither on the other.
- **`resolution/`** is the engine, grouped by lane — `cache/`, `plan/`, `select/`, `path.ts` — because the reasoning
  about it is per lane.
- **`introspection/`** reads the engine's model through the engine's own selection and contexts, never through the
  container.
- **`container/`** composes everything below. The diagnostics (`validate`, `inspect`, `explain`, …) are functions in
  `introspect.ts` that reach the container's private state through `containerInternals` and `containerInspector`,
  exported functions of `container/container.ts` that call static methods of the unexported `DefaultContainer`; the root
  entry does not re-export them. `tests/e2e/tree-shaking.test.ts` bundles the built package and pins that a program
  which only binds and resolves keeps none of them.

A directory names a family of two or more modules and a lone module sits flat at its layer; no file repeats its
directory's name. Every module is a published subpath
([why](./DECISIONS.md#every-module-is-published-at-its-source-path)).

### Build and type-level facts

**The build runs `isolatedDeclarations`**, so every exported value carries an explicit type; a `satisfies` alone does
not name one. The flag is set for the whole repo in `@codefast/typescript-config/library-build.json`.

**Covariance is annotated.** `Token`, `Constructor` and `InjectionDescriptor` declare `out Value`. The engine erases the
value type internally and casts once at a public entry point, which only works while these three stay covariant.

The binding kinds have **no** variance annotation: their lifecycle hooks are methods, compared bivariantly, and
[value-type erasure](#the-engine-erases-the-value-type) depends on that.

## Core model

### Bindings: one shape, one construction site, and the chain is the binding

Every binding is a `BindingChain` from [`binding-chain.ts`](src/container/binding-chain.ts): the object `bind()` returns
is the object the registry stores and the resolver reads. Its class declares every kind's fields first, in one fixed
order, and its own bookkeeping after them as private fields, so all bindings in a process share one hidden class and the
resolver's reads of `kind`, `scope` and `factory` stay monomorphic. The registry stores what it is handed by reference.

The binding's id is `identifier` because `.id()` is a method on the same object, and the hooks are `activationHook` /
`deactivationHook` because `.onActivation()` / `.onDeactivation()` are the steps that set them.

> **Invariant (shape).** `BindingChain` is the only construction site, and its field declarations keep their order. A
> second site or a reordered field gives that binding another hidden class.
> `tests/unit/container/bind-to-builder-order.test.ts` pins the single registration; the warm resolve rows of the
> benchmark suite hold the shape.

### The fluent chain: one object, one registration

**Registration happens on `to*()`, once, in the final slot.** The slot steps — `when*()`, `many()` — write fields on the
unregistered object, so `to*()` registers a binding whose slot, predicate and membership are settled: one probe and one
write, and a displaced binding is either deactivated or kept for its owed teardown. What follows — a scope, a hook — is
written in place on the registered object, and none of it is anything the registry indexes on. Registration mints the id
and happens once, so `id()` is stable for the whole chain and ids rise in the order in which bindings are made. A chain
of a module that is still loading registers with [the module](#loading-a-module), which hands its bindings to the
registry later.

**A rebind of a lone token is one registration.** `rebind(token)` hands out a chain whose registration deactivates the
binding it displaces, so a token held as its lone default binding is swapped by the new chain's own `add`; a token
holding several slots is unbound first.

**A declared binding is a chain that skips its steps.** `binding()` checks a definition and normalises it into a
`DeclaredBinding` once, when the module is defined. Each load makes one `BindingChain` per declaration, copies the final
shape into it and registers it as `to*()` does once its slot steps have run — so a load pays no chain step per binding.
`Module.fromBindings` copies the caller's list and leaves the copy unfrozen, since every load walks it.
`tests/integration/declared-module-parity.test.ts` holds the declared path to an independently written fluent setup.

**The ordering is a type-level guarantee.** `bind()` is typed as `BindToBuilder`, offering the slot steps and `to*()`
only, and each `to*()` returns a builder with no slot step
([Fluent chain](spec/README.md#fluent-chain--the-canonical-invariant-order)). An untyped caller gets
`ChainNotRegisteredError` for a scope, a hook or `id()` before `to*()`, and `ChainAlreadyRegisteredError` for a slot
step or a second `to*()` after it; `whenDefault()` checks the order for that reason alone.

> **Invariant (contract, two halves).** `tests/types/container-api.test.ts` asserts each step is absent from the
> **type** on the wrong side of `to*()`; `tests/unit/container/bind-to-builder-order.test.ts` and
> `binding-chain.test.ts` assert each one **throws** there. Neither asserts the methods are absent from the object,
> which would forbid the single-object shape.

### A token's binding list appends in place and replaces on removal

A token with several bindings keeps them in a list, in the order in which they were made, which is that of their ids.
`add` **appends** the newest to the array; everything else, a `removeById` or a displacement, **replaces** it rather
than splicing. Only [a module that was loading](#loading-a-module) hands over a binding that is not the newest: that one
is inserted by its id, or is itself the one displaced where a newer one has its slot.

Selection walks the registry's list while running `when()` predicates, and a predicate is user code that may rebind the
token being walked. The walk reads the list's length once before it starts: a removal hands it a new array, and an
append lands past the length it read. Every candidate registered at selection start is evaluated, none registered during
it is, and the read side needs no defensive copy.

> **Invariant.** A removal, a displacement or an insertion replaces a token's binding array and never splices one handed
> out; an append lands in place; every selection walk reads its starting length first.
> `tests/unit/resolution/select/candidates.test.ts` pins both halves, and `tests/unit/core/registry.test.ts` the
> insertion.

### The registry keeps the common token in one map, and a record for the rest

Most tokens are bound once, to the default slot, with no predicate. `BindingRegistry` keeps exactly those in one map,
token → binding. A token that becomes anything more — a second binding, a tagged slot, a predicate, a `many()` member —
moves to a map of records, where a record is its binding list plus the tagged-slot indexes, allocated when a tagged slot
first lands. The bindings of a token are in exactly one of the two maps, and move back when its record shrinks to one
default-slot binding. The record map and the id → binding index are built on first need.

So a plain bind is one map write, and a synchronous resolve's first read, `getFastDefault()`, is a bare `Map.get` on the
lone map. `getAll()` on a lone token materialises a one-element list, so the selection lanes ask `getFastDefault()`
first. `has()` with no criteria reads the lone map's size before probing it, and once the lone probe fails,
`getRecorded()` reads the record map alone.

Each map lists its tokens in the order in which they came to it. `initializeAsync()` builds singletons in that order,
those of the lone map first, and a teardown runs the hooks of constants in it. A binding that waits for the end of
[a load](#loading-a-module) therefore has `reservePlace()` enter its token at once: with `undefined` for a binding in
the lone map, with an empty record in the other. `addAwaited()` fills that place, and `releasePlace()` is for a binding
that never comes. The registry counts what waits for each token, so a token has a place until the last of its bindings
has gone.

> **Invariant.** Every read takes an empty place for a token that is not bound, and a token has one only while a binding
> of it waits. `tests/unit/core/registry.test.ts` holds a registry whose bindings come late to one that got each as it
> was made.

> **Invariant (shape).** `getFastDefault()` stays a single own-registry `Map.get` returning the binding — no record
> indirection, no optional chain — and stays under V8's small-function size, so every caller inlines it. A
> default-slot-only token never allocates a record. `tests/unit/core/registry.test.ts` pins the promote/demote
> transitions, `tests/unit/resolution/fast-paths-active.test.ts` the lazily built id index and record map;
> `tests/integration/binding-lookup-parity.test.ts` holds every lookup to a history-free model across random sequences
> of binds, scope changes, removals and rebinds, and `tests/integration/container-retention.test.ts` holds that a
> module-scoped token keeps no disposed or displaced container reachable.

Within a record, last-wins displacement is answered by slot index, never a list walk. The default slot's occupant is in
`defaultOccupant`, a one-criterion slot's in the `simple` map, a two-plus-criterion slot's in the `multi` buckets keyed
by its first criterion (which keep a list walk, since either criterion can lead). A collection member and a
predicate-only binding occupy no slot and are in no index, so registering the _n_-th member of a collection is
constant-time.

> **Invariant.** A binding that occupies a slot is indexed under it for exactly as long as it holds it: an in-place
> change that frees the slot — `many()`, a predicate making it predicate-only — drops the index entry in the same step.
> `tests/unit/core/registry.test.ts` pins displacement through each slot shape and across those transitions.

The registry also keeps one bitmask of the kinds it has ever held, set on `add()` and never cleared, because only its
negative answers must be exact: a registry that never held a constant skips its teardown sweep, and one that never held
an alias answers `defaultSlotAlias()` without probing. Resolve, `hasOwn()` and `explain` all ask that one method whether
a default-slot alias forwards a request's criteria ([`toAlias`](spec/binding.md#toalias--hint-forwarding)).

### `scope` is a total field

Every binding kind declares a `scope`, `AliasBinding` included (`"transient"`, since an alias defers to its target). The
engine therefore reads `scope` as a plain field with no fallback, and the read's type feedback stays one shape.
`effectiveBindingScope()` is that read, named because validation and introspection speak it.

### The engine erases the value type

Every internal lane takes the erased union `Binding` and returns `unknown`. Only the public resolve entry points name
`Value`, and each casts once, where the caller's token is the claim being made. For `Binding<Value>` to stay assignable
to `Binding`, the hooks on `BindingLifecycleHooks` are **methods**, whose parameters TypeScript compares bivariantly.
The public `ActivationHandler` stays a function-typed property, so a user's handler is checked strictly.

> **Invariant (type safety).** Internal lanes take `Binding` and return `unknown`; only the public resolve entry points
> name `Value`. A `Value` parameter on a private method would be an unchecked claim.
> `tests/types/binding-variance.test.ts` fails to compile if the hooks lose method syntax.

### The memoised `frame`, the activation stamp and scope changes

A binding memoises its `frame` — the record a resolution path and a `when()` predicate see for it — from its token,
name, id, kind, slot and scope. It also carries an `activationStamp`: whether it needs the activation pipeline, stamped
with the lifecycle and registry versions it was computed under, so any mutation retires every stamp at once.

`scope` is the one field a chain writes in place after registration, so `singleton()`, `transient()` and `scoped()`
clear a memoised frame when they change the scope. A scope verb that leaves the scope as it was returns at once; one
that changes it releases only what exists — the cached singleton, the scoped entries, the frame — so the
`bind(T).to(X).singleton()` idiom never calls into the scope manager.

A scoped instance lives in the scope manager of the child that resolved it, filed under the binding's `scopedCacheKey`.
The key starts as the id; leaving `scoped` mints a new one, so every entry any child filed under the old key becomes
unreachable and a later return to `scoped` materialises a fresh instance. The id itself never changes.

> **Invariant.** `frame` is cleared whenever `scope` changes in place; leaving `scoped` retires every child's cached
> instance. `tests/unit/resolution/cache-invalidation.test.ts` pins the frame, and
> `tests/unit/container/binding-chain.test.ts` the scoped key for the registering child, a child of the registering
> container, and the async lane.

## Resolution and planning

### The engine and its collaborators

`DependencyResolver` is one class because `#private` access is per class, and the sync and async pipelines both need the
same private state on every hop. Everything that needs no such access is a collaborator:

| Module                                                                                                           | Owns                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [`lookup.ts`](src/resolution/cache/lookup.ts)                                                                    | options-less token → `{binding, owner}` memo, alias hops folded, stamped with the chain's summed registry versions            |
| [`class-introspector.ts`](src/resolution/cache/class-introspector.ts)                                            | per-class facts: constructor params and their settle, `@postConstruct` presence, accessor injection, and the `new` itself     |
| [`activation-need.ts`](src/resolution/cache/activation-need.ts)                                                  | per-binding "does this need the activation pipeline", versioned on the lifecycle manager                                      |
| [`compiler.ts`](src/resolution/plan/compiler.ts)                                                                 | the plan compiler ([Compiled plans and escapes](#compiled-plans-and-escapes))                                                 |
| [`codegen.ts`](src/resolution/plan/codegen.ts)                                                                   | renders a hot plan's `PlanNode` tree as a function of its own, or leaves it a closure where the runtime forbids compiling one |
| [`path.ts`](src/resolution/path.ts)                                                                              | resolution frames and the cycle-detection bookkeeping on a path                                                               |
| [`candidates.ts`](src/resolution/select/candidates.ts), [`constraints.ts`](src/resolution/select/constraints.ts) | candidate selection, `matchesSlot()` — the one slot matcher — and `chooseCandidate()`                                         |
| [`dependency-slot.ts`](src/injection/dependency-slot.ts)                                                         | `DependencySlot`, the shape both dependency sources share, and the `ResolveOptions` derived from it                           |

Lookup caches form their own parent chain mirroring the resolvers', for the same reason.

### What `resolver.ts` holds

**`resolver.ts` holds the `DependencyResolver` class and the module-level helpers its resolve lanes call, and nothing
else.** A method stays in the class when it reads the private state of a resolver in the chain, or when it is a warm
lane. Code that needs neither lives with what it is about: class facts with the class introspector, what `validate`
reports in `introspection/validation.ts` (reading the chain through `bindingsForValidate()`). The plan compiler's host,
the `ForValidate` peeks and `describeCaches()` read private state across the chain and stay. A lookup miss builds its
`TokenNotBoundError` / `NoMatchingBindingError` inline at its throw site, and warm resolve bodies stay methods.

### Two dependency sources, one slot shape

A dependency reaches the engine as a constructor parameter (`ParamMetadata`, read by the class introspector) or a
`toResolved` `InjectionDescriptor`. Both are structurally a `DependencySlot`, so one pair of loops — `#resolveDeps` /
`#settleDeps` — serves both and the plan compiler compiles both.

> **Invariant (one source of truth).** Whether a slot matches a request is decided by `matchesSlot()` alone, and whether
> a request carries exactly one criterion by `singleCriterionOnlyOf()`, where a lone name folds to the reserved
> `slotName` criterion. Every fast lane calls these two rather than re-deciding the rule.

**A dependency's criteria are derived once.** The compiler derives a named or tagged param's `ResolveOptions` at compile
time; the interpreted path memoises them on the slot through `resolveOptionsForSlot`, which is sound across containers
because it derives from the slot alone. The memoised object is **frozen**: one object answers every resolve of that slot
and a predicate receives it as `currentResolveOptions`, so a write through it throws instead of rewriting the request.

**Every slot the engine resolves has one hidden class.** Slots are declared in several shapes, and the memo above would
add properties to them as they are read. The engine copies each slot once where it settles it — `settledParam` for a
class's parameters, `settledDescriptorsOf` when a factory is bound or declared — into one shape with both memos filled.

### Compiled plans and escapes

**A plan.** A transient `class` / `resolved` binding resolved at the top level compiles into a nested-constructor
closure. The static subgraph is cycle-checked at compile time, so executing the plan does no per-resolve bookkeeping.
The first request for a root interprets and the request that repeats it compiles, so a container that resolves a root
once never builds the compiler. The plan map holds a plan or "unplannable", with a set of roots asked once beside it.

**An inlined dependency.** A transient `class` or `resolved` dependency compiles into its parent's plan, to any depth,
so a `toResolved` chain is one plan as a class chain is. An inlined `resolved` node keeps the sync-only check: a promise
from its factory throws `AsyncResolutionError` naming the plan's root as the token asked for and the node as the async
source, as the interpreted path does.

**An escape.** A dependency the compiler cannot see through — a `toDynamic` factory, a scoped binding, an activation
hook, a multi or optional param — compiles to an _escape_: a re-entry into the runtime resolver, seeded with exactly the
ancestors the interpreted path would have pushed and dispatched through the resolve it would have called. Cycle
detection, constraint contexts and errors are therefore those of the interpreted path, and one opaque dependency does
not drop the whole graph from the plan.

> **Invariant.** An escape is behaviourally indistinguishable from the interpreted path: the same ancestors, the same
> call. `tests/unit/resolution/plan/compiler-escapes.test.ts` pins it.

**An escape hands the runtime a copy of its frames.** It passes `[...frames]`, or the one owned copy it lends and
reclaims when a call hands it back at the seed's length, never the array itself. A constraint predicate runs on a live
seed before any push and can re-enter the same cached plan; one indexed write into a shared seed would persist, and a
poisoned frame changes which binding is selected. The interpreted lane's `rootStack` drains after each top-level resolve
and cannot keep such a write.

**A criterion the registry can settle is baked into the plan.** `lookupPathIndependentEntry` bakes a single-criterion
selection into the plan when the candidate carries no predicate and its slot matches; a predicate reads the resolution
path, so it stays the runtime's.

> **Invariant.** An entry reached by a criterion carries that criterion into every escape it falls back to — escapes
> handed no options replay the _default_ slot. `tests/unit/resolution/plan/compiler-named.test.ts` pins it.

**A plan that keeps running is generated as a function of its own.** V8 keeps type feedback per function literal, not
per closure, so the dependency calls inside every closure-plan share feedback across all plan shapes in the process. The
compiler records each plan's shape as a `PlanNode` tree beside the closure, and after `PLAN_CODEGEN_THRESHOLD` runs
renders it through the `Function` constructor into a function with its own feedback, swapped in through
`host.replacePlan` (identity-guarded, so a map recompiled since keeps its newer plan). Below the threshold a plan stays
a closure. Every opaque leaf is a thunk in both renderings. A runtime whose Content Security Policy refuses the
constructor keeps every plan a closure; `RESOLUTION_DIAGNOSTICS` reports `generatedPlanCount`.

> **Invariant.** The closure and the generated function are two renderings of one `PlanNode` tree.
> `tests/unit/resolution/plan/compiler-codegen.test.ts` pins the generated tier against the closure, and
> `tests/unit/resolution/plan/codegen.test.ts` each node kind's rendering.

**An accessor-injected class compiles like any other class.** The compiler reads the class's `@inject` accessor slots in
initializer order (base class first, then declaration order) and compiles each as it compiles a parameter. A plan run
resolves the accessors before `new` and installs a `PreparedAccessorResolution` as the ambient resolution; each
initializer takes the next value only when its slot is the next one prepared and its instance is the one that took the
first. A class built inside the constructor fails that check and resolves through the fallback. A custom reader's own
accessor records keep the class on the interpreted lane. The async plan settles the params first, then resolves the
accessors on the sync lane, then constructs.

> **Invariant.** A plan prepares an accessor value only for a slot an `@inject` initializer will take, and an
> initializer takes one only in order and for the instance that took the first.
> `tests/unit/resolution/fast-paths-active.test.ts` pins both lanes, nesting, a class built in the constructor, a custom
> reader, the async order and the cycle through an accessor.

### Accessor injection and the ambient container

`@inject(token)` on an `accessor` writes `{ key, descriptor }` into `Symbol.metadata` through `context.metadata` and
returns an `init` that supplies the accessor's initial value. `ambient-container.ts` holds a module-level active
container: `runWithContainer` sets it, runs the callback and restores the previous value in a `finally`, so nested
constructions stack correctly. Synchronous JavaScript does not interleave, so a module-level variable is safe; a Worker
has its own module scope.

During a container resolve, the resolver opens its own resolution beside the active container. An `init` takes the value
a compiled plan prepared, or resolves through the engine's path as a dependency of the class being built — so a `when()`
sees the class as its parent and a cycle through an accessor is caught. Outside a resolve it falls back to
`getActiveContainer()` and `container.resolve`; with no container it throws `MissingContainerContextError`.

```
resolver.resolve(Dashboard)
  → opens the active container and the engine's resolution, then new Dashboard(...args)
    → each accessor's init takes the prepared value or resolves on the engine path
    → the constructor body runs with the fields set
    → the previous context is restored, in a finally
  → @postConstruct() runs after the context is closed
```

The default reader keys its records by `Symbol.metadata ?? Symbol.for("Symbol.metadata")`, normalised once at module
load, and keeps no side table.

### Lookup caches and inline caches

**An inline cache in front of a map.** `LifecycleManager.activationHandlersFor()` keeps a one-entry token → hooks cache,
invalidated by `registerActivation`, and a one-entry class → lifecycle methods cache for teardown. The second sits on
the per-container manager rather than the process-lived default reader, so it dies with its container.

**`defaultEntry()`.** `BindingLookupCache.defaultEntry()` serves the two cases the registry's own index cannot: an
**alias**, whose terminal the index cannot name, and a token owned by a **parent**. `null` is an answer ("needs full
selection"), so the one-entry slot tracks absence by token. The map behind the slot is allocated only when a second
distinct token appears in one cache generation.

> **Invariant.** Alias hops are not folded into `registry.getFastDefault()`: an alias terminal may live in a parent
> whose rebind only the chain's summed version can see.

**The chain sum is walked only when something changed.** The memos are stamped with the summed versions of every
registry up the chain, and the plan caches with the summed activation versions. Every registry version bump and every
activation-hook registration also advances one process-wide **state epoch** (`core/state-epoch.ts`), and the lookup
cache memoises its registry sum against it: while the epoch stands, no sum has moved. A root's sum is its own version,
read directly. The activation sum is not memoised on the resolver.

> **Invariant (shape).** `DependencyResolver` carries no per-chain memo fields of its own; a cache that serves one lane
> lives on the collaborator that owns it. The warm transient class row of the benchmark suite holds it.

**`taggedEntry()` mirrors `defaultEntry()`.** It is chain-versioned, `null` means "needs full selection", and predicate-
and alias-carrying hits are declined. Its key is the interned criterion itself. The first shape a generation sees is
parked in a one-entry front, and the map is written only when a second distinct shape appears, because a per-request
child usually asks one `(token, tag)` once.

**A root-level collection is memoised.** `resolveAll` with no options at the top level runs every predicate against the
root context, a constant, so its candidate list is a function of the chain's registries, kept under the chain-version
stamp. When every member is a hook-free constant or a hook-free cached singleton and the chain has no activation hook,
the value list is kept too, stamped with the activation version and handed out as the `ReadonlyArray` the contract
allows. The list settles on the read that repeats the first. The memo is one object built on the first root read, with a
one-entry front before its map. `collection()` stamps the version before the gather, so a predicate that binds during it
leaves the entry stale, and a rebuild clears the front first, since it can throw on an alias cycle. The container routes
a top-level read with no options to `resolveRootCollection`, so `resolveAll` keeps one shape. A read carrying options or
made from a factory does the full gather. `tests/unit/resolution/resolver-collections.test.ts` pins the boundaries.

**The activation-need memo reads the hook field first.** `.onActivation()` writes the hook in place on a registered
binding and bumps no version, so `needsActivation()` answers the binding's own hook from the field before the memo, and
stamps the memo with the registry version too.

> **Invariant.** `needsActivation()` reads a binding's own late hook from the field before the memo, and stamps the memo
> with the registry version. `tests/unit/resolution/cache-invalidation.test.ts` pins every lane.

**One alias walk.** `resolve` and `resolveAsync` both take their terminal binding from `#requireBinding`, so the
alias-cycle walk and the not-bound diagnostics exist once.

### Criteria: interning and the tag indexes

**A criterion is interned.** `TagKey.of()` caches one object per value, so the contract's `Object.is` equality
([`ResolveOptions`](spec/foundation-types.md#resolveoptions)) becomes identity, and the registry keys tagged bindings by
the criterion itself. A value-keyed `Map` would hold `+0` and `-0` equal; the intern cache splits them under a private
symbol.

> **Invariant.** A `BindingTag` is only constructed through `TagKey.of()`, which the brand enforces.
> `tests/unit/resolution/select/tagged-selection.test.ts` pins the `±0` split.

**Tag keys carry a bitmask.** Each key has a bit, each slot the OR of its keys, a request the OR of what it names. A
slot whose keys the request does not cover is rejected by `(requestMask & slotMask) !== slotMask` before any criterion
is read. Bits wrap every 32 keys, which can only yield a false positive that the identity comparison then rejects.
`whenParentTaggedAll` uses the same test on the parent slot's `keyMask` before walking its tags; the `whenAnyAncestor*`
constraints walk `ctx.ancestors`.

**Three spellings are one request.** `tag: pair`, `tags: [pair]` and `name: n` are each one-criterion requests, and
`singleCriterionOnlyOf` admits all three to the single-criterion lane. A request carrying criteria from two sources at
once declines it.

> **Invariant.** Spellings the contract calls equivalent reach the same lane.
> `tests/unit/resolution/select/tag-shorthand-parity.test.ts` pins the lane alongside the answer.

**A one-criterion index miss is a registry miss.** A one-criterion request matches only a slot that is that criterion,
and every one-criterion slot is in the registry's simple index, so an index miss walks to the parent at once.

> **Invariant.** The simple index holds every binding whose slot carries exactly one criterion; anything that lets two
> bindings share a tagged slot indexes both. `tests/unit/resolution/select/tagged-selection.test.ts` pins last-wins on a
> tagged slot, the parent walk, and that a default-slot predicate is never evaluated for a tagged request.

**A name beside one tag has its own memo**, keyed by token, interned name criterion and tag, chain-versioned, filled by
a walk of the first-criterion buckets from either side; a predicate or alias declines to the full path.
`tests/unit/resolution/select/tagged-selection.test.ts` pins both declaration orders.

**`resolveAll` reads the tag index too**, since a one-criterion request's whole answer per container is in it. Both
index lanes evaluate a found binding's predicate.

**Several criteria form a subset query**, served by the `multi` buckets: walking the request's buckets, plus the simple
index under each request criterion, finds each candidate exactly once, with no dedup set. That lane serves `resolve`
only — `resolveAll`'s order follows the token's list — and engages only past a size threshold on the list. Under it, a
first pass over the list answers one predicate-free match directly and a clean miss without building a context; anything
else goes to full selection.

> **Invariant.** A threshold may choose a data structure, never a semantics: both sides answer identically.
> `tests/unit/resolution/select/multi-tag-selection.test.ts` pins subset, specificity, predicate and invalidation.

### `explain` reads the full path and shares the one decision

`explain` reads each registry through `getAll()`, never through `getFastDefault()`, the tagged index or the lookup memo,
and classifies every binding with the resolver's own pieces: membership, `matchesSlot()`, then the predicate against a
`DefaultConstraintContext` built as the resolver builds one. `chooseCandidate()` — the function `selectBinding()` calls
— settles the eligible candidates, and alias hops follow `#requireBinding()`'s rule. `candidateRuleOf()` reads the rule
off the answer, so `resolve` pays nothing for the label. Ancestors given as tokens are selected the same way and pushed
as the frames the resolver would push.

> **Invariant.** `explain` selects the binding `resolve` answers with, whichever lane `resolve` takes, and ends where
> `resolve` throws. `tests/integration/explain-parity.test.ts` compares both on generated bindings on a root and a
> child.

### Cycle detection

A **resolution path** is the chain of ancestors a level is resolved under. A cycle is a binding on its own path.

| Lane                      | Mechanism                                                                | Why                                                                                     |
| ------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Every synchronous lane    | `binding.inFlight`, set on entering the level and cleared on leaving     | Synchronous code does not interleave, so the flag is exact path membership at any depth |
| Async, a factory's prefix | `binding.inFlight`, held for the factory's synchronous prefix            | The request that closes a cycle comes from that prefix                                  |
| A compiled root plan      | `binding.inFlight` on the root, held by the plan for its synchronous run | A plan pushes no frame, so the guard lives inside the plan (both tiers)                 |
| Async, on a branch        | `extendResolutionBranch` — an append-only path, scanned by branch depth  | A continuation's ancestors are on no call stack, and several branches interleave        |

`enterSyncPath` / `leaveSyncPath` in `resolution/path.ts` are the synchronous mechanism: check the flag, set it, push
the frame; pop, clear. The stack still names the path in an error and is what a predicate reads.

**A seeded path is marked around a synchronous call.** The static ancestors a plan seeds into an escape, and the branch
prefix an async level hands a factory's synchronous `ctx.resolve`, reach a synchronous call without any frame having
pushed them. `enterSeededPath` flags their bindings — read off the frames through `bindingsOf`, since every
resolver-built frame carries its binding under a symbol no caller enumerates — and `leaveSeededPath` clears them,
leaving alone any it found already flagged.

> **Invariant.** Marking a seed is idempotent: a binding already flagged was flagged by an enclosing synchronous frame
> still running, and a genuine cycle is reported where the path re-enters it. `tests/unit/resolution/path.test.ts` pins
> it.

**Every path check keys on binding identity, never on a display name** — two `token("app:Config")` are distinct. The
names an error or `ctx.resolutionPath` reports are derived from the frames when asked for.

> **Invariant.** Every lane answers a graph identically — the same value, sharing pattern, error class and message.
> `tests/integration/resolution-lanes-differential.test.ts` generates random graphs and deep chains and holds the
> interpreted lane, the plan tiers, the collection and optional reads, a per-request child and the async entry points to
> one snapshot: the first async resolve to a cold interpreted resolve, the lanes after it to the warm one.

> **Invariant.** `binding.inFlight` is set and released on every exit path, with or without activation hooks.
> `tests/unit/resolution/in-flight-invariants.test.ts` pins it.

### The async pipeline: one branch lane

A factory's request for a dependency is made from its synchronous prefix, but a request made after an `await` has
ancestors on no call stack. So every async level owns a **branch**: its prefix of the path, kept for as long as its
factory holds the context.

`resolveAsyncFromRoot` opens a branch over a fresh array; `extendResolutionBranch` appends while the branch still owns
the next slot and copies its prefix once a sibling has claimed it. Each level pays one `AsyncLevelContext`, which reads
its depth off the branch it was handed. A transient factory with no activation, asked with no options, is served by a
method that is not `async`, so it costs the factory's own promise; a transient factory root reuses the one context its
binding keeps, which `clearBindingFrame` drops with the frame.

A factory's flag is cleared when it returns **its promise**, not when that settles, so a **diamond** resolves: when `A`
awaits `B` and `C` in parallel and both need `D`, `D`'s flag is clear when the second sibling reaches it. A cycle formed
from post-await edges is caught by the branch scan and named from the true root.

> **Invariant.** A level's context answers from that level's own prefix — before an `await`, after one, and while other
> chains are in flight. `tests/unit/resolution/resolver-async.test.ts` pins the three shapes.

> **Invariant (held by the compiler).** A branch only appends to an array it minted. `extendResolutionBranch` alone
> mints an `OwnedBranchStack`, `AsyncLevelContext` accepts nothing else, and `BranchDepth` is branded.
> `tests/types/async-branch-ownership.test.ts` fails to compile if either brand is removed.

**The resolver keeps its most recent root level's context alive in one field.** When a full collection finds no live
`AsyncLevelContext`, code that embedded one weakly deoptimizes, on every such collection.

**A level yields only where something awaits.** The `#settle*` methods answer with the value when the level completed in
the caller's tick and with a promise only where a dependency, factory or hook returned one; the public entry points wrap
that into the promise they hand out and turn a synchronous throw into a rejection. So a fan-out starts its siblings in
order, and a singleton or scoped instance built without yielding is cached before the next sibling starts — a
`toDynamic` factory's `ctx.resolve`, an accessor or a top-level `resolve` finds it as the sync lane would. Only a
genuinely pending materialisation is published in flight, which is the one a synchronous `resolve` refuses.

> **Invariant.** The interpreted async lane completes in the caller's tick whatever the sync lane would complete, and
> caches a singleton or scoped instance before the sibling that may read it starts.
> `tests/unit/resolution/resolver-async-sibling-reads.test.ts` pins the shapes across both lanes and every plan tier.

**Async plans.** `class`, `resolved` and `resolved-async` bindings compile into an async plan; a `dynamic-async` factory
stays opaque on the branch lane. The async plan runs only at a **root** — a `resolveAsync` with no options — because a
request from inside a factory must carry the live ancestors. Each node's promise-ness is settled at compile time: a
synchronous subtree touches no promise, a node with one awaiting dependency awaits it, and several are routed through
`settleInOrder` — `Promise.all` on success, and on failure every sibling settled and the earliest rejection in
declaration order, as the interpreted lane reports. A running async plan is generated from an `AsyncPlanNode` tree
exactly as a sync one is, swapped in through `host.replaceAsyncPlan`.

> **Invariant.** The async plan runs only at a root and mirrors the interpreted async path.
> `tests/unit/resolution/plan/compiler-async.test.ts` pins the lane, the escape criteria, late-hook invalidation and the
> ordering corners.

### The sync context pool, and the stack it lends

A sync resolve needs a resolution context per depth. The resolver keeps a pool indexed by depth, and `reset()` writes a
pooled context's fields only when they differ, since a pooled context lives in old space where each store pays a write
barrier. That comparison can hit only if the stack is the same object, so one `rootStack` is lent per resolver.

> **Invariant (lending protocol).** An empty `rootStack` is the whole protocol: every sync lane pops what it pushes, so
> a non-empty stack is held and the caller mints its own. A nested `container.resolve()` inside a factory sees it empty,
> and a resolve that throws hands it back. A leak costs reuse, never correctness.
> `tests/unit/resolution/in-flight-invariants.test.ts` pins both.

> **Invariant.** A pooled context is reused only for the stack it already holds: pools are keyed by the root stack, and
> any other stack mints a context per call, so a nested resolve never re-points the outer factory's `ctx`.
> `tests/unit/resolution/context-pool-isolation.test.ts` pins it.

### A container defers most of itself

`DefaultContainer`'s constructor builds what a resolve cannot happen without — the registry, the scope manager, the
lifecycle manager and the resolver chain — and each allocates only its hot lane. Everything else arrives on first use:
the inspector; the records of modules and of calls that load them; the scope's in-flight and scoped caches; the
registry's record map, id index and tagged indexes; the per-reader metadata caches, shared by every container reading
through one reader; the plan compiler and plan maps; the lookup memo, class introspector and sync context pool; the
activation-need cache. The registry's fast-default map is one shared empty map until the first `add`. So `createChild()`
allocates one object with a parent reference and copies no binding, and a per-request child that only resolves through
its parent allocates almost nothing. The scope and lifecycle managers stay eager, since every level reads them.

The per-reader metadata cache holds one record per class — constructor metadata, whether it has a `@postConstruct`,
whether accessor injection reads the container, the parameter list — each unknown until first asked and settled by the
first successful instantiation. `hasPostConstruct` starts unknown, never `false`, so the first instantiation reads
lifecycle metadata only after construction. The introspector keeps the last class and its record in front of the map.

> **Invariant.** Deferral is an allocation decision only: an unallocated collaborator reads as a miss, never an error.
> `tests/unit/container/deferred-subsystems.test.ts` exercises each one as the first thing a fresh container does.

### One binding, one container, and the singleton slot

A binding is registered into exactly one registry, and only that container's scope caches it; a child resolving a
parent's token delegates to the parent resolver. So a singleton's instance lives on `binding.instance` (`NO_INSTANCE`
when unset). `ScopeManager` keeps a lazily created list of materialised bindings for disposal and `inspect`; a removal
clears the instance and marks the list, and the next enumeration compacts it.

A scoped instance stays in the child's `Map` under `scopedCacheKey`. Beside it `ScopeManager` keeps each binding with
its owning resolver in caching order (the first in two fields); disposal walks them latest first and hands each instance
to its owner, which runs hooks only when the binding owes a teardown.

> **Invariant.** One binding maps to one owning container; sharing a binding object between registries would make two
> containers share one instance. `tests/unit/resolution/singleton-on-binding.test.ts` pins the chain-shared read,
> invalidation on unbind and rebind, enumeration for disposal, and a cached `undefined` distinct from a miss.

### Loading a module

A container keeps one `LoadedModule` for each run of a setup: what the setup has bound and imported, how far it is, what
it threw, and who holds the module. `ModuleTables.current` finds the one that the next load of a module gets, so a
second call joins the run that the first has begun. The first load allocates the tables, and a container without them
skips all that follows here as it is disposed, since a child for one request comes and goes with each.

**Bindings are staged.** A module's chains register through a `BindingRegistration` of the module's own. While that has
a `staged` list, a binding goes there, and the registry only
[keeps a place](#the-registry-keeps-the-common-token-in-one-map-and-a-record-for-the-rest) for its token.
`#bindStaged()` takes the lists of what a call has loaded and of all that this imports, and adds the bindings to the
registry in the order of their ids. From then on the module has no list, and a late `bind()` reaches the registry at
once. What it binds once it has gone is `orphaned`: kept for its hooks alone.

**Calls wait, setups do not.** A setup never waits for one that is under way, and what it threw stays on its record.
`#closeCall()` reads the records of all that a call needs. It binds when every one has ended well, and otherwise gives
back what the call holds. A failed module is found by other calls until one of them is about to tell its caller. Were it
set up anew sooner, a setup that still runs could load it again, and so on for as long as it fails.

**A module goes with its last holder.** It is held by the calls that have loaded it (`loads`), by the calls under way
that have come to it in their list (`pins`) and by the modules that import it (`importers`). When it loses one of these,
`findUnheld()` goes up through its holders. It stops at the first that a caller holds. When there is none, it has found
the module and those that import each other with it, which go in one step.

**One teardown serves both ways.** `#closeCall()`, `#endSetup()` and `#tearDown()` are generators. Each hands out the
hooks that one module owes, and the caller runs them, waiting for them or not, before it asks for the next. A module's
imports are therefore given back only after its own hooks. What a module that goes had bound is kept with the displaced
bindings until its turn comes, so a dispose that overtakes the teardown still finds it.

> **Invariant.** A load that fails leaves the bindings, their order under each token and the counts as if it had never
> been made. `tests/integration/module-rollback-parity.test.ts` holds a container whose loads fail to a twin that never
> made them, and `tests/unit/container/module-loading.test.ts` pins each case.

> **Invariant.** A container binds what the loads that have ended hold and what that imports, less what an unload has
> taken back. Of its other modules it binds nothing new, and keeps only what a call under way still holds. A token's
> bindings are in the order in which they were made. Every hook that a module owes runs once, and no error of a hook
> goes untold. `tests/integration/module-graph-model.test.ts` holds random graphs and overlapping calls to that.

> **Invariant.** A load walks what its modules import a fixed number of times, and an unload goes up from a module only
> until it finds a caller. `tests/unit/container/module-scale.test.ts` runs out of time when a step for each module
> walks the whole graph, or all the calls under way.

### The disposed guard

Every public entry point but `resolve` calls `#assertNotDisposed()` first: two field reads,
`#disposed || #parent !== undefined`, which a live root never leaves. A child then runs `#assertChainLive()`, one
compare of the process-wide dispose epoch against the epoch its chain was last confirmed live at; the ancestor walk and
the throw sit in `#confirmChainLive()`, reached only after some container was disposed. Each guard method stays under
V8's small-function size. `createChild()` stamps the child with the current epoch.

`resolve` is an own property set at construction to one of two functions — the root's, reading only `#disposed`, and the
child's, behind `#assertChainLive()` — so neither role's compiled resolve carries the other's path. `resolveAsync`,
`resolveOptionalAsync` and `resolveAllAsync` are not `async`: each calls the guard inside a `try` and returns its throw
through `Promise.reject`.

### Shapes in the resolver that read as duplication

`#resolveCandidateSync` / `#settleCandidate` re-check plain-constant and cached-singleton before delegating to
`#resolveBinding`, so a `resolveAll` over cached singletons pays those checks once per candidate rather than twice. In
`#resolveDefaultEntry` the plain-constant test sits inside the `singleton` branch, so no other kind pays for it.
`#taggedBindingsFromChain` returns `[binding]` whole for a root, and `#findBinding` treats a lone candidate as its own
selection. Each is a measured shape; change it against the benchmark suite.

### Upserts

[`core/map-upsert.ts`](src/core/map-upsert.ts) has `getOrInsert`, taking an already-evaluated fallback, and
`getOrInsertComputed`, calling a factory only on a miss. `BindingLookupCache.taggedEntry()` mostly hits, so it takes the
computed form with a module-scope factory; the registry's index insertions mostly miss, so they take the eager one. Both
reject a value type admitting `undefined`, because they read absence with one `get`. They stay the package's own because
`Map.prototype.getOrInsert` is newer than the [Node floor](../../SUPPORT.md#nodejs) and the
[browser floor](../../SUPPORT.md#browsers). A lazily allocated index spells its type arguments
(`this.#field ??= new Map<Key, Value>()`), since TypeScript does not contextually type the right side of `??=`.

## Invariants

The index of every invariant above, with the test that pins it.

**Model and types**

| Invariant                                                                                                              | Pinned by                                                                                         | Where                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `BindingChain` is the only construction site, its fields in one order.                                                 | `tests/unit/container/bind-to-builder-order.test.ts`, the suite's warm resolve rows               | [Bindings](#bindings-one-shape-one-construction-site-and-the-chain-is-the-binding)            |
| Chain steps are absent from the type **and** throw on the wrong side of `to*()`.                                       | `tests/types/container-api.test.ts`, `tests/unit/container/bind-to-builder-order.test.ts`         | [The fluent chain](#the-fluent-chain-one-object-one-registration)                             |
| Only an append lands in place in a token's binding array, all else replaces it, and a selection walk reads its length. | `tests/unit/resolution/select/candidates.test.ts`, `tests/unit/core/registry.test.ts`             | [Binding list](#a-tokens-binding-list-appends-in-place-and-replaces-on-removal)               |
| The common token lives in the lone map alone; `getFastDefault()` is one bare `Map.get`.                                | `tests/unit/core/registry.test.ts`, `tests/integration/binding-lookup-parity.test.ts`             | [The common token](#the-registry-keeps-the-common-token-in-one-map-and-a-record-for-the-rest) |
| A module-scoped token keeps no disposed or displaced container reachable.                                              | `tests/integration/container-retention.test.ts`                                                   | [The common token](#the-registry-keeps-the-common-token-in-one-map-and-a-record-for-the-rest) |
| An empty place in either map reads as a token that is not bound, and a token has one only while a binding of it waits. | `tests/unit/core/registry.test.ts`                                                                | [The common token](#the-registry-keeps-the-common-token-in-one-map-and-a-record-for-the-rest) |
| A slot-occupying binding is indexed under its slot exactly while it holds it.                                          | `tests/unit/core/registry.test.ts`                                                                | [The common token](#the-registry-keeps-the-common-token-in-one-map-and-a-record-for-the-rest) |
| Internal lanes take `Binding` and return `unknown`; lifecycle hooks stay method syntax.                                | `tests/types/binding-variance.test.ts`                                                            | [Value-type erasure](#the-engine-erases-the-value-type)                                       |
| `frame` is cleared whenever `scope` changes in place; leaving `scoped` retires every child's instance.                 | `tests/unit/resolution/cache-invalidation.test.ts`, `tests/unit/container/binding-chain.test.ts`  | [The memoised `frame`](#the-memoised-frame-the-activation-stamp-and-scope-changes)            |
| One binding belongs to one container; the singleton slot lives on the binding.                                         | `tests/unit/resolution/singleton-on-binding.test.ts`                                              | [Singleton slot](#one-binding-one-container-and-the-singleton-slot)                           |
| A load that fails leaves the bindings, their order and the counts as if it had never been made.                        | `tests/integration/module-rollback-parity.test.ts`, `tests/unit/container/module-loading.test.ts` | [Loading a module](#loading-a-module)                                                         |
| A container binds what ended loads hold and what that imports, in the order it was made; each hook owed runs once.     | `tests/integration/module-graph-model.test.ts`                                                    | [Loading a module](#loading-a-module)                                                         |
| A load walks what it imports a fixed number of times; an unload goes up only until it finds a caller.                  | `tests/unit/container/module-scale.test.ts`                                                       | [Loading a module](#loading-a-module)                                                         |

**Selection and lookup**

| Invariant                                                                                                              | Pinned by                                                   | Where                                                                 |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------- |
| `matchesSlot()` and `singleCriterionOnlyOf()` are the only places their two rules are decided.                         | the parity and selection tests in this table                | [One slot shape](#two-dependency-sources-one-slot-shape)              |
| `explain` selects the binding `resolve` answers with, whichever lane `resolve` takes, and ends where `resolve` throws. | `tests/integration/explain-parity.test.ts`                  | [`explain`](#explain-reads-the-full-path-and-shares-the-one-decision) |
| A `BindingTag` is only constructed through `TagKey.of()`; the index never conflates `+0` and `-0`.                     | `tests/unit/resolution/select/tagged-selection.test.ts`     | [Criteria and tag indexes](#criteria-interning-and-the-tag-indexes)   |
| Equivalent spellings (`tag`, `tags`, folded `name`) reach the same lane.                                               | `tests/unit/resolution/select/tag-shorthand-parity.test.ts` | [Criteria and tag indexes](#criteria-interning-and-the-tag-indexes)   |
| The simple index holds every one-criterion slot.                                                                       | `tests/unit/resolution/select/tagged-selection.test.ts`     | [Criteria and tag indexes](#criteria-interning-and-the-tag-indexes)   |
| The multi-tag size threshold switches data structure only.                                                             | `tests/unit/resolution/select/multi-tag-selection.test.ts`  | [Criteria and tag indexes](#criteria-interning-and-the-tag-indexes)   |
| Alias hops are folded where the chain version stamp is, never in `registry.getFastDefault()`.                          | structural                                                  | [Lookup caches](#lookup-caches-and-inline-caches)                     |
| `needsActivation()` reads a late hook from the field before the memo.                                                  | `tests/unit/resolution/cache-invalidation.test.ts`          | [Lookup caches](#lookup-caches-and-inline-caches)                     |
| The root-level collection memo is dropped by any registry or activation change.                                        | `tests/unit/resolution/resolver-collections.test.ts`        | [Lookup caches](#lookup-caches-and-inline-caches)                     |

**Plans and escapes**

| Invariant                                                                     | Pinned by                                             | Where                                                     |
| ----------------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------- |
| An escape is behaviourally indistinguishable from the interpreted path.       | `tests/unit/resolution/plan/compiler-escapes.test.ts` | [Compiled plans and escapes](#compiled-plans-and-escapes) |
| An escape hands the runtime a copy of its frames, never the shared array.     | structural                                            | [Compiled plans and escapes](#compiled-plans-and-escapes) |
| An entry reached by a criterion carries that criterion into every escape.     | `tests/unit/resolution/plan/compiler-named.test.ts`   | [Compiled plans and escapes](#compiled-plans-and-escapes) |
| A generated plan and its closure are two renderings of one `PlanNode` tree.   | `tests/unit/resolution/plan/compiler-codegen.test.ts` | [Compiled plans and escapes](#compiled-plans-and-escapes) |
| An accessor value is prepared only for a slot an initializer takes, in order. | `tests/unit/resolution/fast-paths-active.test.ts`     | [Compiled plans and escapes](#compiled-plans-and-escapes) |
| The async plan runs only at a root and mirrors the interpreted async path.    | `tests/unit/resolution/plan/compiler-async.test.ts`   | [The async pipeline](#the-async-pipeline-one-branch-lane) |

**Cycle detection and paths**

| Invariant                                                                                     | Pinned by                                                    | Where                                                     |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| `binding.inFlight` is set and released on every exit path.                                    | `tests/unit/resolution/in-flight-invariants.test.ts`         | [Cycle detection](#cycle-detection)                       |
| Path checks key on binding identity, never on a display name.                                 | structural                                                   | [Cycle detection](#cycle-detection)                       |
| A seeded path is marked idempotently.                                                         | `tests/unit/resolution/path.test.ts`                         | [Cycle detection](#cycle-detection)                       |
| Every lane answers a graph identically — value, sharing and error.                            | `tests/integration/resolution-lanes-differential.test.ts`    | [Cycle detection](#cycle-detection)                       |
| A branch appends only to an `OwnedBranchStack` it minted; `BranchDepth` is branded.           | `tests/types/async-branch-ownership.test.ts`                 | [The async pipeline](#the-async-pipeline-one-branch-lane) |
| A level's context answers from its own prefix before and after an `await`.                    | `tests/unit/resolution/resolver-async.test.ts`               | [The async pipeline](#the-async-pipeline-one-branch-lane) |
| The async lane completes in the caller's tick whatever the sync lane would, and caches first. | `tests/unit/resolution/resolver-async-sibling-reads.test.ts` | [The async pipeline](#the-async-pipeline-one-branch-lane) |

**Pooling, lending and deferral**

| Invariant                                                                                         | Pinned by                                              | Where                                                             |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------- |
| An empty `rootStack` is the lending protocol; a nested resolve sees it empty, a throw returns it. | `tests/unit/resolution/in-flight-invariants.test.ts`   | [The context pool](#the-sync-context-pool-and-the-stack-it-lends) |
| A pooled context is reused only for the stack it already holds.                                   | `tests/unit/resolution/context-pool-isolation.test.ts` | [The context pool](#the-sync-context-pool-and-the-stack-it-lends) |
| Deferral is an allocation decision only.                                                          | `tests/unit/container/deferred-subsystems.test.ts`     | [Deferral](#a-container-defers-most-of-itself)                    |
| `DependencyResolver` carries no per-chain memo fields of its own.                                 | the suite's warm transient class row                   | [Lookup caches](#lookup-caches-and-inline-caches)                 |

## License

Released under the [MIT License](./LICENSE).
