# Container API

**Mental model.** A container holds bindings, resolves tokens into values, owns the instances it caches, and can spawn
child containers that see its bindings. Its members are grouped in [The Container interface](#the-container-interface).

## Creating a container

```ts
import { Container } from "@codefast/di";

// Static factory — never new Container()
const container = Container.create();

// Construction-time options — what the container must know before it exists
const container = Container.create({ metadataReader: customReader });

// From modules — load all modules, then return the container
const container = Container.fromModules(AppModule, DatabaseModule);
const container = await Container.fromModulesAsync(AppModule, DatabaseModule);
```

`fromModules`/`fromModulesAsync` take modules variadically, so there is no room for options. When you need both, use
`Container.create(options)` followed by `load(...)`/`loadAsync(...)` — exactly what those two factories do.

## Resolution

**Mental model.** Six resolve methods cover three questions — one value, an optional value, or every value — each in a
sync and an async form. Sync never returns a `Promise` it created; if anything on the path is async, the sync form
throws. A `Promise` that is itself the bound value — `toConstantValue(somePromise)` — is returned as the value it is.

| Method                 | Returns                       | When there is no binding | When the binding is async |
| ---------------------- | ----------------------------- | ------------------------ | ------------------------- |
| `resolve`              | `Value`                       | `TokenNotBoundError`     | `AsyncResolutionError`    |
| `resolveAsync`         | `Promise<Value>`              | `TokenNotBoundError`     | Resolves                  |
| `resolveOptional`      | `Value \| undefined`          | `undefined`              | `AsyncResolutionError`    |
| `resolveOptionalAsync` | `Promise<Value \| undefined>` | `undefined`              | Resolves                  |
| `resolveAll`           | `Value[]`                     | `[]`                     | `AsyncResolutionError`    |
| `resolveAllAsync`      | `Promise<Value[]>`            | `[]`                     | Resolves                  |

```ts
const logger = container.resolve(Logger); // ^? LoggerService
const db = await container.resolveAsync(Database); // ^? DatabaseService
const analytics = container.resolveOptional(Analytics); // ^? AnalyticsService | undefined
const plugins = container.resolveAll(Plugin); // ^? Plugin[]

// Named / tagged hint
const fileLogger = container.resolve(Logger, { name: "file" });
const petrolEngine = container.resolve(Engine, { tag: Fuel.of("petrol") });
```

### `resolveOptionalAsync` error semantics

> **Normative.**
>
> - The token has no binding → returns `undefined` (no `TokenNotBoundError`).
> - The token has a binding but the async binding throws at runtime (a failed DB connect, say) → **re-throw** that
>   error, do not turn it into `undefined`.
> - The token has a binding but nothing matches the hint → returns `undefined` (no `NoMatchingBindingError`).
> - The token is an alias whose chain ends at a token nothing matches → returns `undefined`: an alias is transparent, so
>   a dangling chain is the same miss the target would be. An alias **cycle** still throws `CircularDependencyError` — a
>   cycle has no absent reading. The same holds for `resolveAll` / `resolveAllAsync`: a dangling alias member is
>   skipped, never thrown.

### `resolveAll` + `ResolveOptions` — filter semantics

```ts
container.bind(Logger).to(ConsoleLogger); // default slot
container.bind(Logger).whenNamed("file").to(FileLogger); // named "file" slot

container.resolveAll(Logger); // → [ConsoleLogger, FileLogger]
container.resolveAll(Logger, { name: "file" }); // → [FileLogger]
container.resolveAll(Logger, { name: "x" }); // → [] (empty array, no throw)
```

> **Normative.** `resolveAll` / `resolveAllAsync` **never throw `TokenNotBoundError`** — they return `[]` when nothing
> matches.

### Async contamination — the propagation rule

**Mental model.** Async is contagious along the dependency path: one async link makes every consumer above it async.

> **Normative.** If token `A` depends on token `B`, and `B` has a `toDynamicAsync`/`toResolvedAsync` factory or an async
> `@postConstruct()`, then `A` is async too. Async contamination spreads along the entire dependency path, and
> `container.resolve(A)` throws, at resolve time. The error names what is async:
>
> - an **async factory** throws `AsyncResolutionError`, whose message and `asyncSourceToken` name the token in the chain
>   that carries it;
> - an **async hook** — `@postConstruct()` or `onActivation` returning a `Promise` — throws `AsyncActivationError`,
>   carrying `hookKind` and, for a method, `methodName`
>   ([`AsyncActivationError` vs `AsyncResolutionError`](errors.md#asyncactivationerror-vs-asyncresolutionerror)).

```
AsyncResolutionError: Token 'app:Api' requires async resolution because 'app:Database'
in its dependency chain has an async factory. Use container.resolveAsync(app:Api).
  asyncSourceToken: "app:Database"
```

### Singleton async creation — serialized

**Mental model.** Two callers racing for the same async singleton wait on the same creation, so the factory runs once.

> **Normative.** Concurrent `resolveAsync(Token)` calls for the same singleton token **share one in-flight creation**:
>
> 1. A call made while the creation is pending creates no new instance. It receives a `Promise` of its own that settles
>    with the shared result.
> 2. Once the creation settles, the next call either reads the cached instance or, if the creation rejected, starts a
>    new one (retry).
> 3. A materialization that completes without awaiting — a synchronous factory, a class whose dependencies and hooks all
>    settle synchronously — is cached before `resolveAsync` returns, so a synchronous `resolve` issued in the same tick
>    reads the instance instead of throwing `AsyncResolutionError`; only a materialization still pending refuses it.

```ts
// Both get the same instance — the factory runs only once
const [a, b] = await Promise.all([container.resolveAsync(Database), container.resolveAsync(Database)]);
// a === b: true
```

### Code generation and Content Security Policy

A container may generate code through the `Function` constructor for a binding it resolves repeatedly. A runtime that
refuses the constructor (a Content Security Policy without `unsafe-eval`) is supported: the container then does without.

> **Normative.** The two paths are indistinguishable to a caller — the same instances, the same errors, the same cycle
> detection. A container reports how many plans it has generated as `generatedPlanCount`, through the
> `RESOLUTION_DIAGNOSTICS` symbol ([Public API](README.md#public-api)).

## Managing bindings

```ts
// Add a binding
container.bind(Logger).to(ConsoleLogger);

// Unbind by token — removes every binding of the token (all named/tagged slots included)
container.unbind(Logger);
await container.unbindAsync(Database); // when the binding has an async onDeactivation

// Unbind exactly one binding by BindingIdentifier
container.unbind(consoleLoggerBindingId);
await container.unbindAsync(dbBindingId);

// Unbind every binding in the container (the parent is untouched)
container.unbindAll();
await container.unbindAllAsync();
// unbindAll also clears module bookkeeping, so a module loaded before it can be load()ed again

// Rebind — remove every own binding of the token, then bind again
// If the token has no own binding yet → throws RebindUnboundTokenError
container.rebind(Logger).to(FileLogger).singleton();
```

> **Normative — `unbindAll` forgets the modules.** Clearing every binding also forgets every module, those
> [still loading](#a-module-that-goes-while-it-loads) included, so a module loaded before `unbindAll` can be `load()`ed
> again rather than being silently skipped as already-loaded. Both are done before the first deactivation hook runs: a
> module singleton's hook still fires, and one that throws leaves no module counted as loaded.

### `rebind` semantics

**Mental model.** `rebind` means "replace a binding that already exists in _this_ container". It is an atomic
unbind-then-bind, never a way to override a parent.

> **Normative.** `rebind(token)` only affects the **own** bindings of the current container. If the token is only bound
> at the parent (not at the child), `child.rebind(token)` throws `RebindUnboundTokenError`. When the old bindings owe no
> deactivation, `rebind()` removes nothing up front and `to*()` swaps in place — there is no gap between the unbind and
> the bind. When they owe one, `rebind()` unbinds and deactivates them itself, before any replacement exists.

> **`rebind` and the parent chain.** To override a parent binding from a child container (the common test pattern), use
> `bind()` at the child — resolution prefers the child over the parent:
>
> ```ts
> const testContainer = container.createChild();
> // Right — use bind() to create the override at the child
> testContainer.bind(Database).toConstantValue(mockDatabase);
> // No rebind() needed, because the child has no own binding yet
> ```

### `unbind` and singleton deactivation

> **Normative.** When `unbind(token)` or `unbind(bindingId)` is called:
>
> - The binding is removed from the registry immediately (no gap).
> - If the binding is a singleton and already cached, `onDeactivation` and `@preDestroy()` **are called synchronously**
>   when the handlers are sync.
> - If a handler is async, `unbindAsync()` must be used — a sync `unbind()` on a binding with async deactivation throws
>   `AsyncDeactivationError`. By the time it throws, the call has finished everything but the waiting: the binding is
>   removed, and every deactivation stage of every instance it owed — container hooks, the binding's own hook,
>   `@preDestroy()` — has run, an async stage included. Only the promises those stages returned are left unawaited; a
>   rejection among them is swallowed rather than reported. Nothing remains to retry, and `unbindAsync()` on the same
>   token afterwards finds nothing bound. The same holds for `unbindAll()`, `rebind()` and `unload()`.
> - `unbind(bindingId)` reaches a binding a later last-wins bind displaced, too: its cached singleton, or a constant's
>   owed `onDeactivation`, runs then rather than at `disposeAsync()`.

### `rebind` and async deactivation

> **Normative.** Deactivation of the old singleton follows the same rule as `unbind`:
>
> - If the old binding has **no** async `onDeactivation` (or no `onDeactivation` at all): a sync `rebind()` is safe.
> - If the old binding **does** have an async `onDeactivation`: a sync `rebind()` throws `AsyncDeactivationError` — the
>   same behaviour as a sync `unbind()`. The throw comes from `rebind()` itself, after the old bindings are removed and
>   every deactivation stage of their instances has run (its promise unawaited); no replacement is committed, whatever
>   shape the token had, so the token is left unbound.

There is no `rebindAsync()` ([why](../DECISIONS.md#async-is-in-the-name-and-the-compiler-enforces-it)), so the required
workaround is:

```ts
// When the old binding has an async onDeactivation:
await container.unbindAsync(Logger); // deactivate the old singleton
container.bind(Logger).to(FileLogger).singleton(); // create the new binding
```

## Module management

```ts
// Load a module synchronously
container.load(FeatureModule);

// Load a module asynchronously (when there is an AsyncModule)
await container.loadAsync(AsyncFeatureModule);

// Unload — only accepts SyncModule
// Reason: an AsyncModule's bindings may own async teardown, so it unloads through unloadAsync.
// A SyncModule still needs unloadAsync when any of its deactivation handlers is async.
container.unload(FeatureModule);

// Unload asynchronously — accepts both SyncModule and AsyncModule
await container.unloadAsync(AsyncFeatureModule);

// An auto-register registry is a SyncModule — load and unload it like one
container.load(appRegistry);
```

### What a load binds

**Mental model.** A load sets up its modules first and binds afterwards, all in one step
([why](../DECISIONS.md#a-load-binds-in-one-step-or-not-at-all)).

> **Normative.** `load()`, `loadAsync()`, `Container.fromModules()` and `Container.fromModulesAsync()` set up the
> modules they list, in order, each with the modules it imports. Once all these setups have ended and none has thrown,
> the call registers what they bound in one step.
>
> - Nothing on the container shows any of it before that, not even to a setup: `resolve*()` and `has()` do not find it,
>   and `unbind()` and `rebind()` do not reach it. A module whose bindings a setup reads is loaded by another call
>   first, made before this one or in the setup.
> - A token keeps its bindings in the order in which they were made, whichever load ends first. Of two that fill one
>   [slot](binding.md#slots-and-last-wins--the-exact-definition), the one made last wins, be it a setup's or one that
>   the app has made while a `loadAsync()` ran.
> - A `load()` made in a setup is a call of its own, whose bindings are there when it returns. Only when what it loads
>   needs a module whose setup still runs are they bound later, once that setup has ended.

### A load that fails

> **Normative.** When a setup throws, the call goes on to no other module of its list. It waits for the setups it needs
> that have begun, and fails with what was thrown first. The container then holds what it would hold had the call not
> been made, save what a setup did to the container itself, such as a load of its own:
>
> - Nothing of the call was registered, so it displaced nothing. A module that was loaded before stays, counted as
>   before.
> - The `onDeactivation` of each constant that a setup had bound runs. Such a hook can resolve nothing that only this
>   call was to bind.
> - The hooks of the last listed module come first, and those of each module before those of what it imports. An
>   `import()` that fails in a sync setup has run the hooks of what it loaded before all of these.
> - When hooks throw too, the call fails with one `AggregateError`: what the setup threw, then what each hook did. For a
>   hook that returns a promise, a sync call reports an `AsyncDeactivationError`, as
>   [a sync `unbind()`](#unbind-and-singleton-deactivation) does.
>
> An `import()` in a sync setup fails in the same way, and a setup that catches the error goes on without the import. An
> async setup hears nothing of an import that fails: the call that loads the module does.

### Loads that overlap

**Mental model.** The setup of a module runs once, however many calls load the module at the same time.

> **Normative.**
>
> - `loadAsync()` waits for the setup of a module that another call is loading, and for those of all that it imports,
>   directly or not. When one of them fails, every call that waits for it [fails too](#a-load-that-fails).
> - Once one of these calls has rejected, the next call that comes to the failed module runs its setup again. A module
>   that had imported it before and is still loading fails with the earlier setup, and so does each call that needs that
>   module.
> - The module is bound by the first of these calls to end well, and stays when another one fails.
> - Several `loadAsync()` of the same modules, in whatever order each lists them, are one load that counts for each of
>   its callers.
> - Modules that import each other load as any others do, since an `import()` of a module whose setup is running returns
>   at once.
> - Only `import()` tells the container which module needs which. A setup that awaits a `loadAsync()` or an
>   `unloadAsync()` of its own module, or of one that imports it, never ends. Nor do two setups that each await a load
>   of the other's module, nor a hook that awaits a load or an unload which waits for that hook.
> - A setup or a hook that loads a module again whenever that module fails goes on for as long as it fails.

### Reference counting for shared deps

**Mental model.** A module imported by several others is set up once and torn down once — when the last importer is
gone.

> **Normative.** The container tracks ownership per `(module, container)` pair with a reference count. If `ModuleA`
> imports `ModuleB`, and `AppModule` also imports `ModuleB`, then `ModuleB` is set up only once. `ModuleB` is only
> unbound when its ref-count reaches 0.

```ts
container.load(ModuleA); // ModuleA (ref:1) + ModuleB (ref:1)
container.load(AppModule); // AppModule (ref:1) + ModuleB (ref:2 — setup is a no-op)

container.unload(ModuleA); // ModuleA unloaded; ModuleB ref:2→1 — not unbound
container.unload(AppModule); // AppModule unloaded; ModuleB ref:1→0 — ModuleB unbound
```

> **Normative — modules that import each other.** Their imports of each other do not keep them. Once no call and no
> other module holds any of them, all of them are unbound in one step, before the first of their hooks runs, so a hook
> of one finds none of the others. The hooks begin with those of the module that was unloaded, and follow the imports
> from there.

> **Normative — what an unload takes back.** Loads are counted, not told apart by who made them.
>
> - An unload of just the modules that a running `loadAsync()` lists takes back that load, the oldest where there are
>   several. One that has failed still counts as running until it has given back what it holds and the hooks that this
>   sets off have run, unless ended calls have loaded all of these modules meanwhile.
> - Any other unload takes back, for each time it lists a module, a load of it that has ended, else one that still runs,
>   else the hold of the module that imported it last.

### `Container.fromModules` dedup behaviour

```ts
// ModuleA and ModuleB both import(LoggerModule)
const container = Container.fromModules(ModuleA, ModuleB);
// LoggerModule.setup() runs only once — deduped by object identity
// LoggerModule ref-count = 2 (from ModuleA and ModuleB)
```

> **Normative.** Dedup is based on **object identity**, not on `name`. Two different module objects with the same `name`
> are two different modules — no dedup. `name` exists only for error messages and logging.

### `unload` and cached singletons

> **Normative.** When `unload(module)` or `unloadAsync(module)` is called and the ref-count reaches 0:
>
> - The bindings are removed from the registry.
> - Cached singleton instances belonging to that module are **deactivated** — `onDeactivation` and `@preDestroy()` are
>   called.
> - Only then does the module give back what it imports, one module after the other, so a hook can still resolve what
>   its module imported, save modules that [import it in turn](#reference-counting-for-shared-deps).
> - A hook that throws stops neither the unload nor the hooks of other instances. The call then throws that error, or an
>   `AggregateError` of several in the order the hooks ran.
> - A binding the module registered that a later last-wins bind displaced is torn down the same way: its cached
>   singleton, or a constant's owed `onDeactivation`, runs at this unload rather than waiting for `disposeAsync()`.
> - A sync `unload()` is only safe if every deactivation handler is sync. If any is async, `unloadAsync()` must be used:
>   a sync `unload()` that meets one throws `AsyncDeactivationError` only after the module is unloaded and every
>   deactivation stage of its instances has run, as [a sync `unbind()`](#unbind-and-singleton-deactivation) does.
>
> A call that lists several modules unloads one after the other. It leaves alone a module that was not loaded when the
> call was made, though a hook may load it meanwhile.

### A module that goes while it loads

> **Normative.** An unload can take a module out of a call that still loads it
> ([when](#reference-counting-for-shared-deps)). From then on the call sets that module up and binds it only when
> another of its modules imports it. It goes on with its other modules, and fails only when a setup or a hook throws.
>
> - A module that the call has yet to come to can still go with an unload of another load of it. The call then sets it
>   up again at its turn.
> - `unloadAsync()` waits for the setup of the module and those of all it imports before it runs the hooks of what they
>   had bound.
> - `unload()` waits for none. It runs the hooks of a module whose setup has ended. Those of one whose setup still runs
>   follow when that ends, and what they throw then fails each call that waits for that setup.
> - `unbindAll()`, `unbindAllAsync()` and `disposeAsync()` take out every module that is loading, and wait for no setup.
>   A call that still runs registers nothing more. The hooks of what its setups had bound come after those of what was
>   registered. Those of a setup that still runs wait for its end after an unbind, and run at once in a dispose.
> - What a setup binds once its module has gone is never registered, and what it imports is not loaded. The hook of a
>   constant bound so runs when the setup ends, or at `disposeAsync()` for one bound later still.

### What a module does after its setup

> **Normative.** Code that a setup has started and did not wait for can still bind and import after the setup has ended.
> What it does then goes with the module, as what the setup did.
>
> - A binding is registered at once, or with the others while the load still runs.
> - An `import()` is a load of its own, for which no call waits. When it fails, a sync module hears of it from
>   `import()`, and for an async one it is an unhandled rejection. Once the module has failed or is about to go, such an
>   import does nothing.

## Container-level activation hooks

Besides per-binding `.onActivation()`, the container supports container-level hooks — they apply to **every** binding of
a token, including bindings added after the hook was registered:

```ts
container.onActivation(Logger, (ctx, logger) => {
  logger.setCorrelationId?.(ctx.graph.currentResolveOptions?.name ?? "default");
  return logger;
});

container.onDeactivation(Database, async (db) => {
  await db.flushMetrics();
});
```

> **Normative — a container-level hook is register-only.** There is no call that removes one, and `unload`,
> `unloadAsync`, `unbindAll` and `unbindAllAsync` leave it in place: a token bound again later still runs it.

> **Normative — a child container does not inherit container-level hooks.** A hook fires only for bindings of the
> container it was registered on. When a child resolves a token from the parent (walking up the parent chain), the
> parent's hooks fire because the binding belongs to the parent.

> **Order.** Accessor initializers (inside `new`) → `@postConstruct()` → per-binding `onActivation()` → container-level
> `onActivation()`. Deactivation runs in reverse: container-level `onDeactivation()` → per-binding `onDeactivation()` →
> `@preDestroy()`. The full diagram is in [Lifecycle hooks](binding.md#lifecycle-hooks).

## Child containers

**Mental model.** A child sees every parent binding and may add or override its own. Instances the child creates for its
own bindings belong to the child; parent singletons stay with the parent.

```ts
// A child inherits every parent binding; parent singletons are not re-created at the child.
// Disposing it deactivates its scoped instances, then every singleton DEFINED at it (the parent is untouched).
{
  await using scoped = container.createChild();
  scoped.bind(RequestId).toConstantValue(crypto.randomUUID());
  const handler = scoped.resolve(RequestHandler);
  // scoped[Symbol.asyncDispose]() is called automatically at the end of the block
}
```

> **Normative — asynchronous disposal only.** The container implements `Symbol.asyncDispose` and not `Symbol.dispose`:
> `await using` disposes it, and a synchronous `using` is a compile error
> ([why](../DECISIONS.md#a-container-disposes-asynchronously-only)).

**Scoped bindings — the request scope pattern.** A `scoped` binding is a singleton within one child container, and is
deactivated with it: disposing the child runs the `onDeactivation` hooks and `@preDestroy()` of every scoped instance it
cached, latest first and before its own singletons, with the hooks of the container that owns each binding — the same
container whose hooks activated it. The pattern for request scope in a web framework:

```ts
// One child container per request, in a middleware whose `next()` settles when the handler does
app.use(async (ctx, next) => {
  await using requestScope = container.createChild();
  requestScope.bind(RequestContext).toConstantValue({ request: ctx.request });
  ctx.container = requestScope;
  await next(); // the handler runs here, so the scope is still open
});

// The handler uses requestScope
const handler = ctx.container.resolve(UserController);
// When the middleware's block exits, await using calls requestScope.disposeAsync() for you
```

The scope lives exactly as long as the block that opened it, so the block must not exit before the handler finishes: a
middleware that calls `next()` without awaiting it — or returns `next()` un-awaited — disposes the scope under a handler
still running. [Example 22](../examples/22-per-request-scope/README.md) is the full guide, with TanStack Start server
functions and server routes.

`createChild()` copies no bindings: a child holds a reference to its parent and reads through it.

> **Normative — disposing a container reaches its descendants.** A container whose parent (or any ancestor) has been
> disposed is itself disposed: `isDisposed` reads `true`, and every resolve, `has` and mutation is refused with
> `DisposedContainerError`, including the child's own bindings — a child never keeps building instances from a torn-down
> chain. A child of a disposed ancestor cannot be revived — open a fresh `Container.create()` for an independent one.
>
> Disposing an ancestor refuses the child's operations but does **not** tear the child down: the child's own singletons
> are deactivated only by the child's own `disposeAsync()`, which stays callable after its ancestor is gone. Dispose
> each child you created — `await using` does it at scope exit.

## Container state lifecycle

> **Normative.** A container has an `isDisposed` state, exposed as a readonly property. After `disposeAsync()` is
> called:
>
> - Every mutation (`bind`, `unbind`, `rebind`, `load`, `unload`) throws `DisposedContainerError`.
> - Resolution operations (`resolve*`, `has*`, `inspect`) are refused with `DisposedContainerError` too.
> - A method that returns a promise — `resolveAsync`, `resolveOptionalAsync`, `resolveAllAsync`, `loadAsync`,
>   `unloadAsync`, `unbindAsync`, `unbindAllAsync`, `initializeAsync` — refuses with a promise rejected with
>   `DisposedContainerError`, never a synchronous throw, so `.catch()` and `Promise.allSettled` observe the refusal.
> - `disposeAsync()` is idempotent: calling it again is a no-op — no throw, no double-deactivation. This holds for a
>   child whose ancestor is already disposed, so an `await using` child still tears down cleanly at scope exit.
> - A descendant of a disposed container is disposed too — it reports `isDisposed` and refuses the same operations,
>   because its resolution walks a chain that is gone.

```ts
const container = Container.create();
container.bind(Logger).to(ConsoleLogger);

await container.disposeAsync();

container.resolve(Logger); // throws DisposedContainerError
container.bind(Logger).toSelf(); // throws DisposedContainerError
await container.resolveAsync(Logger); // rejects with DisposedContainerError

// Idempotent: calling disposeAsync() again is a no-op
await container.disposeAsync(); // safe — no throw, no double-deactivation
```

## `initializeAsync` — warm up singletons

```ts
await container.initializeAsync();
```

Resolves and caches every `singleton` binding in **the current container** (the parent is not included). The purpose:
fail fast at startup on a config error, and remove lazy-init latency from the first request.

> **Normative — scope, cross-container behaviour, and idempotency.**
>
> - Only singletons defined at the current container are warmed up — it does not walk up to the parent.
> - **Each singleton binding is instantiated directly, not re-selected** — warming never runs another binding whose
>   criteria happen to be a subset of the singleton's slot.
> - If singleton A at the child depends on singleton B at the parent, resolving A triggers resolving B at the parent and
>   caches B there. `initializeAsync()` on a child can therefore indirectly trigger parent singletons.
> - A `toConstantValue` binding is **not skipped** when it has an `onActivation` — the activation runs and the result is
>   cached. A `toConstantValue` with no `onActivation` is skipped (there is nothing to resolve).
> - **Idempotent:** calling it repeatedly is safe — an already-cached singleton is not recreated and its factory does
>   not run again.
> - Bindings added **after** `initializeAsync()` is called are not warmed up automatically — call it again if needed.
> - A singleton carrying a `when()` predicate is **skipped**: a predicate reads the resolution path, and warm-up has no
>   path to hand it, so such a singleton is created by its first real resolve.

## `validate` — checking the graph before the first resolve

```ts
validate(container);
```

Walks the dependency graph and throws `ScopeViolationError` for any violation of the scope matrix in
[Scope](binding.md#scope). An `injectOptional()` dependency counts whenever it is bound — a singleton captures it just
the same — and imposes nothing when it is not.

> **Normative — analysis scope.** `validate` can only statically analyse bindings whose deps are declared explicitly. A
> class declares its constructor's list and its
> [`@inject` accessors](decorators.md#property-injection-through-the-accessor-field-decorator):
>
> | Binding kind                     | Can `validate` analyse it?           |
> | -------------------------------- | ------------------------------------ |
> | `to(Class)` with `@injectable`   | ✅ Fully analysed                    |
> | `toSelf()` with `@injectable`    | ✅ Fully analysed                    |
> | `toResolved(factory, deps)`      | ✅ Analyses the deps array           |
> | `toResolvedAsync(factory, deps)` | ✅ Analyses the deps array           |
> | `toAlias(target)`                | ✅ Traced to the target — transitive |
> | `toDynamic(ctx => ...)`          | ❌ Its own deps are opaque           |
> | `toDynamicAsync(ctx => ...)`     | ❌ Its own deps are opaque           |
> | `toConstantValue(value)`         | ✅ No deps — always OK               |

**Alias chains.** When tracing an alias (`toAlias(target)`), `validate` follows the chain to the final binding. If a
`singleton` consumer aliases to a `scoped` target, that is a scope violation. `validate` checks transitively — not only
direct dependencies.

**Dynamic factories.** What a `toDynamic` or `toDynamicAsync` factory resolves inside its body is **opaque** to
`validate`: it never reports a violation there, so it has no false positives but can miss one. The binding itself is
still checked as a dependency — a singleton that depends on a transient `toDynamic` binding is a violation like any
other. At runtime, a factory's own captive dependency is caught only when it breaks something: a singleton factory
resolving a `scoped` binding from the root throws `MissingScopeContextError`, while one capturing a `transient`
dependency raises nothing.

**Dependencies that cannot resolve.** Every binding the walk reaches is a singleton, which resolves its dependencies
from the chain of the container that owns it — so a parent-owned singleton reached from a child is read from the
parent's chain, as `resolve` reads it. A required dependency nothing in that chain selects therefore fails however the
graph is entered, and so does a binding met twice on one path. `validate` throws what `resolve` would:
`TokenNotBoundError` or `NoMatchingBindingError` with the `path` from the singleton down to the miss, alias hops
included, or `CircularDependencyError` with the cycle. An optional dependency and an `injectAll` collection never miss.

> **Normative — what `validate` leaves to `resolve`.** A transient or scoped consumer's dependencies are not reported
> missing, since a child container may bind them before it resolves the consumer; and neither is a request whose only
> slot-matching candidates carry a `when()` predicate, since the predicate reads a resolution path the walk does not
> have. Both keep the check free of false positives.

Call `validate(container)` after loading every module, before serving the first request.

## Introspection

> **Normative — a method is what running code calls; a diagnostic is a function.** What application code calls while it
> runs (`has`, `hasOwn`, `resolve*`) is a method; a diagnostic is a free function that takes the container
> ([why](../DECISIONS.md#diagnostics-are-functions-not-container-methods)).

`has` and `hasOwn` are methods of the container. Everything else that checks or describes a container without resolving
from it — `validate`, `lookupBindings`, `inspect`, `explain` and `generateDependencyGraph` — is a function that takes
the container.

```ts
// Check whether there is any binding at all — checks the whole parent chain
// Returns true if the token has a binding, even if only named/tagged slots (no default)
container.has(Logger);
container.has(Logger, { name: "file" }); // check a binding exists AND matches the hint

// Check a binding exists — the current container only (own)
container.hasOwn(Logger);
container.hasOwn(Logger, { name: "file" });

// Every binding of a token (own only, no walk up to the parent)
// Returns [] rather than undefined when there is no binding
const bindings = lookupBindings(container, Logger); // readonly BindingSnapshot[]

// A snapshot at the moment of the call
const snapshot = inspect(container); // ContainerSnapshot

// Why a request selects the binding it does — read-only, nothing is instantiated
const explanation = explain(container, Logger, { name: "file" }); // ResolutionExplanation

// The dependency graph as JSON
const graph = generateDependencyGraph(container, { includeParent: false }); // ContainerGraphJson
```

### `has(token)` vs `has(token, hint)`

**Mental model.** `has(token)` asks "is this token bound at all?". `has(token, hint)` asks "would this hint find a
binding?". Neither asks "will a hintless resolve succeed" — that needs a default slot.

```ts
container.bind(Logger).whenNamed("file").to(FileLogger);
// There is no default slot

container.has(Logger); // true  — there is a binding (named "file")
container.has(Logger, { name: "file" }); // true  — a binding matches the hint
container.has(Logger, { name: "console" }); // false — no binding matches the hint

container.resolve(Logger); // throws NoMatchingBindingError — there is no default slot
container.resolve(Logger, { name: "file" }); // FileLogger
```

> **`has` vs `hasOwn`.** `has(token)` checks the whole parent chain. `hasOwn(token)` checks the current container only —
> useful when you need to know whether a binding is defined at the child or inherited from the parent.

> **`lookupBindings` returns `[]` rather than `undefined`.** Consistent with `resolveAll` — no bindings means an empty
> array, not `undefined`. To check whether a binding exists, use `has()`.

### The `ContainerSnapshot` interface

`ContainerSnapshot` carries: `ownBindings` (every binding at this container, excluding the parent),
`cachedSingletonCount` (how many singletons are cached here, also excluding the parent), `hasParent`, and `isDisposed`.
`inspect` on a disposed container throws `DisposedContainerError`, like every other read, so a snapshot you hold always
reads `isDisposed: false` — the field records the state the snapshot was taken in. `ownBindings` lists one token's
bindings in the order in which they were made; the order between tokens is unspecified.

Each `BindingSnapshot` carries: `tokenName`, `kind`, `scope`, `slot`, `id`, and `isMany` — `true` for a collection
member, the binding `resolveAll` takes and `resolve` never selects
([Slots and last-wins](binding.md#slots-and-last-wins--the-exact-definition)).

> **Exact shape:** `src/introspection/inspector.ts` — `ContainerSnapshot`, `BindingSnapshot`.

### `explain(container, token, options?)` — why this binding and not another

`explain` answers for one request what `resolve(token, options)` would do with it, without instantiating anything: the
bindings each registry offered, what selection made of each, the rule that settled it, and the binding the request ends
on. It reads the chain in the order `resolve` does — the container asked, then each parent — and decides by the same
rules, so its answer is the engine's, not a model of it.

```ts
container.bind(Settlement).toSelf();
container.bind(Logger).to(ConsoleLogger);
container.bind(Logger).when(whenParentIs(Settlement)).to(AuditLogger);

explain(container, Logger).steps[0].candidates.map((candidate) => candidate.verdict);
// ["eligible", "predicate-refused"] — no parent, so the predicate refuses

explain(container, Logger, { ancestors: [Settlement] }).steps[0].rule;
// "sole-predicate" — inside Settlement's factory, the guarded binding wins
```

- **`steps`** holds one entry per registry that holds a token the lookup asked for, in reading order, and again for each
  alias the lookup follows. Each step carries `tokenName`, `depth` (`0` is the container asked, `1` its parent), every
  binding the registry holds for the token as `candidates` in the order in which they were made, the `rule` that settled
  the step, and the binding it `selected`. A step with no eligible candidate has neither, and the lookup moves up.
- **A candidate's `verdict`** is `eligible`, `slot-mismatch` (the slot declares a criterion the request does not carry,
  or the request carries criteria and the slot is the default one), `predicate-refused` (the slot matched and `when()`
  returned `false`), or `collection-member` (a `many()` binding, which only `resolveAll` takes).
- **The `rule`** is the step of [the more-specific rule](binding.md#the-more-specific-rule) that decided, in its order:
  `sole-candidate`, `sole-predicate` (the only eligible candidate carrying a predicate), `most-criteria` (the slot
  declaring more criteria than every other), or `ambiguous`. `default-alias` marks a request whose criteria matched no
  slot and that the token's default-slot alias forwards ([`toAlias`](binding.md#toalias--hint-forwarding)).
- **`selected`** is the binding the request resolves to after every alias hop, and **`outcome`** says how the lookup
  ended: `selected`, or the error `resolve` throws in its place — `unbound` (`TokenNotBoundError`), `unmatched`
  (`NoMatchingBindingError`), `ambiguous` (`AmbiguousBindingError`), `alias-cycle` (`CircularDependencyError`).
- **`options.ancestors`** names the resolutions the request is nested in, outermost first. Each is selected as a request
  with no criteria nested in the ones before it, and becomes a frame of the path the request's predicates read — the
  parent is the last one. An ancestor that selects nothing makes `explain` throw the error its own `resolve` would. The
  lookup runs on the container asked, the way a factory's `ctx.resolve()` runs on its own container.

`explain` runs `when()` predicates exactly as `resolve` does, which is safe because the contract makes a predicate pure.
On a disposed container it throws `DisposedContainerError`, like every other read.

> **Exact shape:** `src/introspection/explanation.ts` — `ResolutionExplanation`, `ExplanationStep`,
> `CandidateExplanation`, `ExplainOptions`.

### Resolving what a snapshot points at

A snapshot's `slot` states the binding's criteria; `bindingSlotToResolveOptions(slot)` turns them into the
`ResolveOptions` that selects it, so a caller can go from introspection back to a resolve without rebuilding the hint by
hand. It is the binding-side twin of `injectionSlotToResolveOptions`
([`DependencySlot`](foundation-types.md#dependencyslot)).

```ts
for (const binding of lookupBindings(container, Logger)) {
  const value = container.resolve(Logger, bindingSlotToResolveOptions(binding.slot));
}
```

> **Normative.** The default slot — no name, no criteria — yields `undefined`, the hint a `resolve` with no criteria
> takes. Otherwise the reserved criterion **folds into `name`** rather than being restated in `tags`, an already-present
> `name` winning over it, and the remaining criteria are returned as `tags`, omitted when none remain
> ([`ResolveOptions`](foundation-types.md#resolveoptions)). The result therefore matches exactly the slot it came from,
> whichever spelling declared it.

A collection member's slot is the default slot, so the options it yields select the token's ordinary default binding
rather than the member — read members with `resolveAll`.

### The `ContainerGraphJson` interface

`ContainerGraphJson` has three parts: `nodes`, `edges`, and `includesParent` (whether parent bindings were folded in —
it depends on `GraphOptions`).

Each **`GraphNode`** carries `id` (the `BindingIdentifier` rendered as a decimal string, or `"unbound:<tokenKey>"` for a
placeholder node), `tokenName`, `tokenKey` (the token's own identity — two tokens sharing a name still differ by key;
stable within one process), `kind` (or `"unbound"`), `scope` (or `"unbound"`), and `fromParent`.

Each **`GraphEdge`** runs from the consumer (`from`) to the dependency (`to`), with `optional` and `slotName` (the named
slot the edge points at, if the binding declares one). The `label` field is **for display only** — read
`optional`/`slotName` rather than parsing the string. The label forms: `"[0]"`, `"[1]"`, … for deps by index;
`"[logger]"` for an `@inject` accessor, by its name; `"name:file"` for a named dep; `"tag:fuel=petrol"` for a tagged
dep; `"alias"` for an alias edge; and the suffix `" optional"` when the dep is optional.

`GraphOptions` has one field: `includeParent`, defaulting to `false`.

> **Exact shape:** `src/introspection/dependency-graph.ts` — `ContainerGraphJson`, `GraphNode`, `GraphEdge`,
> `GraphOptions`.

**What the graph represents — and what it does not:**

- **An optional dep that is not bound still appears**, as a placeholder node with `kind`/`scope` = `"unbound"` and an
  edge carrying `optional: true`. That keeps "optional but absent" distinct from "not a dependency". "Bound" means bound
  within the graph: with `includeParent: false`, an optional dep that only an ancestor binds is a placeholder too.
- **A required dep that is not bound is skipped** — `validate` reports one a singleton needs; the graph draws what is
  bound.
- **`injectAll` fans out to every binding** of the token, each edge carrying its `slotName`.
- **Edge targets are filtered by resolution's own slot rules**
  ([`validate`](#validate--checking-the-graph-before-the-first-resolve)): a request that names nothing will not connect
  to a named binding it could never have resolved.
- **Predicates (`when...`) are not evaluated** — a predicate needs a real resolve context, so the graph keeps every
  candidate that has one.
- **With `includeParent: true`**, every ancestor's bindings join the graph (`fromParent: true`), and each edge follows
  resolution's own walk up the chain: a single dependency connects to the nearest container holding a binding its slot
  matches — a child binding the request cannot select shadows nothing — and an `injectAll` connects to every match in
  the chain, as `resolveAll` does.

## The Container interface

Put together, a container exposes these groups of members:

| Group                 | Members                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| State                 | `isDisposed`                                                                                          |
| Binding               | `bind`, `unbind`, `unbindAsync`, `unbindAll`, `unbindAllAsync`, `rebind`                              |
| Module                | `load`, `loadAsync`, `unload`, `unloadAsync`                                                          |
| Container-level hooks | `onActivation`, `onDeactivation`                                                                      |
| Resolution            | `resolve`, `resolveAsync`, `resolveOptional`, `resolveOptionalAsync`, `resolveAll`, `resolveAllAsync` |
| Child                 | `createChild`                                                                                         |
| Disposal              | `disposeAsync`, `[Symbol.asyncDispose]`                                                               |
| Initialisation        | `initializeAsync`                                                                                     |
| Introspection         | `has`, `hasOwn`                                                                                       |

The functions that take a container instead are `validate`, `lookupBindings`, `inspect`, `explain` and
`generateDependencyGraph`. The static factories are `create(options?)`, `fromModules(...)`, `fromModulesAsync(...)`.
`ContainerOptions` has one field, `metadataReader` — defaulting to the decorator reader, and inherited by children.

> **Exact shape:** `src/container/container.ts` — `Container`, `ContainerOptions`, `ContainerStatic`;
> `src/container/introspect.ts` — the functions that take a container.
