# Decisions — `@codefast/di`

## Charter

**Problem.** InversifyJS v8 still needs `reflect-metadata` and the legacy `experimentalDecorators` and
`emitDecoratorMetadata` flags, because its decorator layer reads constructor types from emitted metadata. Its service
identifier, `string | symbol | Newable<T>`, is not branded, so `container.get<WrongType>("my-service")` compiles and
returns the wrong type.

**Goals.**

- No `reflect-metadata`: no polyfill and no legacy compiler flags.
- Standard decorators and `Symbol.metadata`, with `experimentalDecorators` off.
- A branded `Token<Value>` that never leaks `any`, so `resolve` returns the type that was bound.
- No runtime dependencies, and ESM only.
- Learn the good parts of InversifyJS v8's API — lifecycle hooks, the fluent builder, the sync/async naming convention —
  and rebuild them from scratch.

**Non-goals.**

- Compatibility with any version of InversifyJS.
- Framework adapter packages. A per-request scope is `createChild()` plus `await using`, a pattern rather than a package
  ([Example 22](./examples/22-per-request-scope/README.md)).
- Hidden behaviour: automatic binding of unbound classes, a container-wide default scope, a plugin system, or a global
  registry.
- Decorating third-party classes from outside; a class that cannot carry decorators is described through a
  `MetadataReader` instead.

## Services are identified by a branded token

**Status:** Accepted

**Context.** A `string | symbol | Newable<T>` identifier lets a caller name any type at the resolve site, and nothing
checks it against what was bound.

**Decision.** The sole identifier is `Token<Value>`, a branded type only `token()` can produce. A class may also serve
as its own token when no abstraction is needed.

**Consequences.** `container.get<WrongType>("id")` has no equivalent: the token carries the type. Strings and symbols
are not identifiers, and a display name is a label, never the identity.

## Dependencies are declared on standard decorators, never reflected

**Status:** Accepted

**Context.** Standard decorators have no parameter decorators (TS1206) and emit no constructor types, so the
dependencies of a constructor cannot be discovered.

**Decision.** `@injectable([deps])` declares constructor dependencies as an explicit array, checked against the
constructor at compile time. `inject()`, `injectOptional()` and `injectAll()` are plain functions that build its
elements. Every dependency is declared; a subclass redeclares its own.

**Consequences.** There is no `@inject` on a parameter, no `@multiInject`, `@optional`, `@named`, `@tagged` or
`@unmanaged`, and no `@injectFromBase` / `@injectFromHierarchy`: the deps array replaces all of them. Decorators stay
optional — an app wired through `toResolved`, `toDynamic` and declared modules needs none.

## Async is in the name, and the compiler enforces it

**Status:** Accepted

**Context.** InversifyJS v8 took the right convention — unqualified is sync, an `Async` suffix is async — but its
`toDynamicValue` accepts both sync and async factories, so nothing tells a caller which resolve to use.

**Decision.** Every method that returns a `Promise` carries the `Async` suffix, even without a sync twin
(`disposeAsync()`). Factories split by type: `toDynamic` must return a value, `toDynamicAsync` a `Promise`, and
`toResolvedAsync` mirrors `toResolved`. A sync `resolve` that meets async work throws rather than returning a `Promise`.

**Consequences.** There is no `rebindAsync()`: rebinding is a reconfiguration step taken when no traffic is flowing, and
`unbindAsync()` followed by `bind()` states the intent in two explicit steps.

## A binding chain has one order: slot, strategy, scope, lifecycle

**Status:** Accepted

**Context.** InversifyJS v8 allows `when*` after the scope, so a binding's shape can change after it is declared, and an
activation hook declared before the scope leaves unclear whether it fires per resolve or once.

**Decision.** The chain is `when*()` → `to*()` → scope → `on*()`, enforced by the type each step returns. The slot comes
first because it is what the registry files the binding under and what last-wins compares: known before `to*()`, the
binding registers once, in its final shape. Lifecycle comes after the scope so a reader knows which context a hook runs
in, and `onDeactivation` exists only on the builders whose instances something owns (singleton, scoped, constant).

**Consequences.** No later step can move a binding to another slot or bring back what it displaced. A transient binding
cannot declare `onDeactivation` — a compile error rather than InversifyJS's runtime error. Untyped callers get
`ChainNotRegisteredError` or `ChainAlreadyRegisteredError` instead of a silent no-op.

## The default scope is transient, and no container overrides it

**Status:** Accepted

**Context.** A default scope that a container setting can change makes `bind(X).to(Y)` mean different things in
different files.

**Decision.** A binding with no scope is `transient`, a constant fixed at each `to*()`. There is no container-level
`defaultScope`.

**Consequences.** Transient is the one scope that can never create a captive dependency on its own, so the default never
introduces a violation. A binding that needs shared state or a lifecycle says `singleton()` or `scoped()`.

## A name is a criterion, matched by the one superset rule

**Status:** Accepted

**Context.** Comparing a request's `name` by equality while matching its tags as a superset gave two selection models
that disagreed whenever a request carried both a name and a tag.

**Decision.** A name is a criterion of the reserved tag key `slotName`, so `whenNamed(n)` is
`whenTagged(slotName.of(n))` and `{ name: n }` is `{ tag: slotName.of(n) }`. A slot matches when the request carries
every criterion it declares; the more-specific rule breaks ties. Criteria are minted by `TagKey.of()` and interned, so
identity comparison is the `Object.is` the contract states.

**Consequences.** Adding a criterion to a request matches more slots, never fewer. Predicate ambiguity is
`AmbiguousBindingError`, a caller error. A criterion built by hand matches nothing.

## A request scope is a child container

**Status:** Accepted

**Context.** InversifyJS's `inRequestScope()` ties an instance to one resolve tree, and its `new Container({ parent })`
mixes configuration with hierarchy.

**Decision.** `Container.create()` builds a root and `container.createChild()` a child. `scoped()` means one instance
per child container, deactivated when that child is disposed; resolving it with no child throws
`MissingScopeContextError`. A child sees every parent binding and overrides one with its own `bind()`.

**Consequences.** Walking up the parent chain needs no opt-in. Tests override a binding in a child instead of
`snapshot()` / `restore()`. `rebind()` only replaces a binding the same container owns.

## A container disposes asynchronously only

**Status:** Accepted

**Context.** An `onDeactivation` hook or a `@preDestroy()` method may be async.

**Decision.** The container implements `Symbol.asyncDispose` through `disposeAsync()`, and not `Symbol.dispose`.

**Consequences.** `await using` disposes a container; a synchronous `using` is a compile error rather than a teardown
that silently skips awaiting.

## Modules only add bindings, and their type says whether they are async

**Status:** Accepted

**Context.** InversifyJS's `ContainerModule` callback can `unbind` and `rebind` other modules' bindings, and nothing in
the type separates a module with async setup from one without; structurally, two interfaces carrying only a `name` are
interchangeable.

**Decision.** A `ModuleBuilder` offers `bind` and `import` only. `SyncModule` and `AsyncModule` carry distinct brands,
and a sync builder imports only sync modules. A module is a pure description; the container deduplicates by object
identity and reference-counts what it loaded.

**Consequences.** No module can remove another's bindings; a test overrides after loading. `load(asyncModule)` and a
sync module importing an async one are compile errors. A module object can be loaded into many containers at once.

## A load binds in one step, or not at all

**Status:** Accepted

**Context.** A setup, an import and a deactivation hook are code the container does not own. Each can throw, and an
async one takes its time while other calls go on. Bindings that took effect as a setup made them would show the rest of
the app a module that is half there. Taking them back after a throw cannot be done in full: an instance built meanwhile
keeps what it was given, and another load may have displaced the same binding since.

**Decision.** What a setup binds is set aside. The call that loads the module registers all of it in one step, once
every setup it needs has ended well. When one throws there is nothing to undo: what was set aside is dropped, after the
hooks of its constants have run. What is set aside has its place among the bindings and among the tokens from the start.
So as long as no load fails and nothing is unbound, rebound or unloaded while one runs, which of two loads ends first
decides neither who wins a slot nor which service starts before another.

A call that needs a module which another call is loading waits for that one setup and shares its outcome. The calls wait
and the setups never do, so modules may import each other.

An unload goes on when a hook throws, and reports it at the end. A module keeps its imports until its own hooks have
run, since a hook may use them. Modules that import each other cannot each go last, so they go together.

**Consequences.** A setup cannot resolve what its own call loads; another call has to load that first. One module that
fails takes the others of its call with it, so a module the app can do without is loaded in a call of its own. A setup
that awaits a load or an unload which waits for that setup never ends, and nothing tells the container so. Loads are
counted, not named, so an unload cannot tell whose load it takes back. A dispose or an unbind of everything waits for no
setup, and can close what one still uses.

## Auto-registration uses an explicit registry, never a global

**Status:** Accepted

**Context.** A global registry is a side effect at import time: hard to tree-shake and hard to isolate in tests.

**Decision.** `@injectable(deps, { autoRegister })` records a class in a registry made by
`createAutoRegisterRegistry(name)`, and the registry is a `SyncModule` a container loads and unloads.

**Consequences.** A registry is an ordinary object that can be passed around, mocked or discarded. Nothing binds itself
without a container loading it, and there is no per-resolve `autobind`.

## Property injection goes through `accessor` only

**Status:** Accepted

**Context.** Constructor injection is immutable, easy to test and needs no container context, but a class whose
constructor a framework owns, or one closing a dependency cycle, needs another way in.

**Decision.** `@inject(token)` also decorates an instance `accessor` field, which the container fills during `new`.
Plain fields and static accessors are not supported; `@postConstruct()` and `@preDestroy()` take several public methods
per class.

**Consequences.** The surface stays narrow: restricting injection to `accessor` is an API choice, not a limit of the
decorators proposal. Accessor injection replaces InversifyJS's `LazyServiceIdentifier` for circular dependencies.

## Errors are typed, and `InternalError` means a library bug

**Status:** Accepted

**Context.** InversifyJS v8 reports predicate ambiguity as `InternalError` and has no `code` on its errors, so a caller
cannot tell its own mistake from a library bug or branch without matching messages.

**Decision.** Every error extends the abstract `DiError` and declares a `code` from the `DiErrorCode` union, plus the
context fields a caller needs. `InternalError` is reserved for a broken invariant inside the library.

**Consequences.** Every caller misuse has its own class — `AmbiguousBindingError`, `AsyncDeactivationError`,
`DisposedContainerError`, `RebindUnboundTokenError` and the rest — including the ones only an untyped caller can reach.

## Diagnostics are functions, not container methods

**Status:** Accepted

**Context.** Checking or describing a container (`validate`, `inspect`, `explain`, the dependency graph) is heavy code
most production bundles never run.

**Decision.** What running code calls — `has`, `hasOwn`, `resolve*` — is a method; a diagnostic is a free function that
takes the container.

**Consequences.** A bundle that never calls a diagnostic leaves it out, and a dev-only guard around `validate` drops the
introspection code with it.

## Every module is published at its source path

**Status:** Accepted

**Context.** The repository is the package's own main consumer, and its tools and tests reach the engine's collaborators
directly.

**Decision.** `package.json#exports` is generated from `dist/`, with no exclusion and no renamed specifier, and the root
entry re-exports the public API.

**Consequences.** Full access over encapsulation: reorganising `src/` renames published specifiers, and that rename
ships with a changeset. The specification promises only what the root exports.

## InversifyJS v8 is a reference, not a compatibility target

**Status:** Accepted

**Context.** InversifyJS v8 is the API this library learned from, so most of its features have a counterpart here under
another shape.

**Decision.** Keep the concepts that hold up, renamed where the name was unclear, and drop the rest.

**Consequences.** The mapping a migrating reader needs:

| InversifyJS v8                                        | `@codefast/di`                                                  |
| ----------------------------------------------------- | --------------------------------------------------------------- |
| `inSingletonScope()` / `inTransientScope()`           | `singleton()` / `transient()`; `scoped()` is per child          |
| `toService(id)`                                       | `toAlias(token)`, which returns a builder and forwards the hint |
| `getIdentifier()`, `unbind(bindingId)`                | `.id()`, `unbind(id)`                                           |
| `isBound()` / `isCurrentBound()`                      | `has()` / `hasOwn()`, both taking a hint                        |
| `get(id, { optional: true })`                         | `resolveOptional()` / `resolveOptionalAsync()`                  |
| `getAll()` (sync only)                                | `resolveAll()` / `resolveAllAsync()`, `[]` when nothing matches |
| `toResolvedValue(factory, injectOptions)`             | `toResolved(factory, deps)` and `toResolvedAsync`               |
| `toFactory(ctx => fn)`                                | `toConstantValue(fn)` or `toDynamic`                            |
| `getAll(id, { chained: true })`                       | The parent chain is always walked                               |
| `new Container({ autobind })`, `container.register()` | Not offered                                                     |

## Examples are deterministic

**Status:** Accepted

**Context.** The docs site shows each example beside its output, captured into a generated file and checked for drift
([docs sites architecture](../../docs/proposals/docs-sites-architecture.md#generated-content)). Examples that read the
wall clock, mint random ids or race real timers print something new on every run, so a capture could never be checked.

**Decision.** An example reads time and mints ids only through dependencies it injects: `ClockToken`, bound to a
`SimulatedClock` that starts at a fixed instant and moves only when the earliest pending sleep wakes, and
`IdSourceToken`, bound to a `SeededIdSource`, both from `examples/support/`. Concurrent simulated work sleeps on that
clock, never on a real timer. A layered example may keep a system adapter behind its own port as long as nothing it
prints depends on it. The output is never normalised after the run.

**Consequences.** Every run prints the same bytes, so `docs-capture --check` can fail on any difference; an example that
prints something new fails that check until its source is fixed. Examples on the simulated clock finish without waiting
on the wall clock.

## License

Released under the [MIT License](./LICENSE).
