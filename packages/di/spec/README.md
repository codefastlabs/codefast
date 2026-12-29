# Specification — `@codefast/di`

This is the behavioural contract of `@codefast/di`: what it guarantees to callers and what an implementation must
satisfy. Everything stated here is observable through the public API. Why the API has this shape is in
[`DECISIONS.md`](../DECISIONS.md); how the engine is built is in [`ARCHITECTURE.md`](../ARCHITECTURE.md); how to use it
is in [`README.md`](../README.md).

Two kinds of callout recur:

- **Normative** — the contract. An implementation must satisfy it; a caller may rely on it.
- **Exact shape** — the source file that declares a type. The source is authoritative for field-level shape; the
  specification is authoritative for behaviour.

## Documents

| Document                                   | Scope                                                                                                                                               |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [foundation-types.md](foundation-types.md) | The types every API shares: scopes, identifiers, handlers, `ResolveOptions`, the resolution and constraint contexts, `DependencySlot`, `TokenValue` |
| [token.md](token.md)                       | `token()`: creating one, display names, the type signature, a class as a token                                                                      |
| [binding.md](binding.md)                   | The fluent chain: binding kinds, scope, constraints, aliases, explicit deps, lifecycle hooks, slots and last-wins, the `Binding` union              |
| [container.md](container.md)               | `Container`: creation, resolution, managing bindings, modules, hooks, children, state lifecycle, `initializeAsync`, `validate`, introspection       |
| [decorators.md](decorators.md)             | `@injectable`, `inject`, inheritance, the `MetadataReader` port, accessor injection, lifecycle decorators, auto-registration, the tsconfig setup    |
| [constraints.md](constraints.md)           | The `when*` parent and ancestor predicates: signatures, semantics, composability                                                                    |
| [modules.md](modules.md)                   | Sync, async and declared modules, loading and unloading, the module interface                                                                       |
| [errors.md](errors.md)                     | The `DiError` taxonomy, and the boundary between a library bug and a caller error                                                                   |

## Scope and requirements

`@codefast/di` is a dependency-injection container for TypeScript with no runtime dependencies. It is not compatible
with any version of InversifyJS ([Charter](../DECISIONS.md#charter)).

> **Normative — what a consumer must bring.**
>
> - **ESM only.** There is no CommonJS build.
> - **The runtime floor in [`SUPPORT.md`](../../../SUPPORT.md)**: the Node.js floor, which ships explicit resource
>   management, or a browser on the [browser floor](../../../SUPPORT.md#browsers). `await using` also needs the browser
>   to ship explicit resource management; `disposeAsync()` needs nothing extra.
> - **TypeScript ≥ 7** ([support policy](../../../SUPPORT.md#typescript)). Standard decorators are TypeScript's default,
>   so `experimentalDecorators` and `emitDecoratorMetadata` stay **off** and `reflect-metadata` is never loaded.
> - **The explicit resource management types.** The declarations key `Container`'s disposal by `Symbol.asyncDispose`,
>   which no numbered `lib` declares; `@types/node` 24 or later, or `ESNext.Disposable` in `lib`, supplies it
>   ([tsconfig setup](decorators.md#tsconfig-setup)).
> - Decorators themselves are optional: an application that declares every binding explicitly needs nothing beyond the
>   runtime and the module format.

## Design principles

### Sync and async names

**Unqualified = sync, `Async` suffix = async**, with no exception and never a `Sync` suffix. A method that returns a
`Promise` carries the suffix even when it has no sync twin
([Async is in the name](../DECISIONS.md#async-is-in-the-name-and-the-compiler-enforces-it)).

```ts
container.resolve(Logger); // sync
container.resolveAsync(Database); // async — an async factory is in the chain
container.load(AppModule); // sync
container.loadAsync(LazyModule); // async — the module has async setup
container.disposeAsync(); // async — no sync twin, and still suffixed
```

### Token as the identifier

The sole identifier is `Token<Value>`, a branded type only the library's factory can produce. A class may also be used
directly as a token ([Token API](token.md)).

### Fluent chain — the canonical, invariant order

A binding is declared as a chain of four steps. Only the strategy is required, and the order never changes
([why](../DECISIONS.md#a-binding-chain-has-one-order-slot-strategy-scope-lifecycle)).

```
bind(token)
  .when*(…)     // 1. Slot — optional, always before to*
  .to*(…)       // 2. Strategy — required; registers the binding
  .scope()      // 3. Scope — optional, always after to*
  .on*(…)       // 4. Lifecycle — optional, always after scope
```

> **Normative.** The compiler enforces this order through each step's return type:
>
> - `when*` and `many()` **cannot** be called after `to*()` — the builder `to*()` returns has no slot step, and a caller
>   without types gets `ChainAlreadyRegisteredError`. The slot is final once the binding registers.
> - Scope **cannot** be called before `to*()` — `bind(token)` returns a `BindToBuilder`, which offers the slot steps and
>   `to*()` only, and a caller without types gets `ChainNotRegisteredError`.
> - Lifecycle hooks **cannot** be called before `scope()` — `BindingBuilder` (the result of `to*()`) does not expose
>   `on*`. `toConstantValue()` is the exception: a constant is always a singleton, so its builder offers `on*` directly.

### Other principles

- **Explicit wiring.** Decorators are optional; an entire app can be written with explicit bindings.
- **Last-wins per slot.** Of two bindings of a token in one slot, the one made last wins; bindings in different slots
  are kept side by side ([Slots and last-wins](binding.md#slots-and-last-wins--the-exact-definition)).
- **Eager commit.** On a container, `to*()` commits the binding into the registry immediately, exactly **once** for the
  whole chain, in its final slot. Every read after that (`has`, `resolve*`, `validate`, `inspect`) sees it, even if the
  chain is abandoned midway; a later scope or hook is written in place on the registered binding. In a module's setup it
  commits to the module, whose bindings [the load registers](container.md#what-a-load-binds).
- **Async must be explicit.** `resolve()` on an async binding throws `AsyncResolutionError`; it never returns a
  `Promise` it created. Once an async singleton is cached — by `resolveAsync()` or `initializeAsync()` — a plain
  `resolve()` returns that instance.
- **Lifecycle is first-class.** `onActivation` and `onDeactivation` per binding, inferred from the binding's type, plus
  container-level hooks for every binding of a token.
- **Singleton async creation is serialized.** Concurrent `resolveAsync` calls for one singleton share one in-flight
  creation ([Resolution](container.md#singleton-async-creation--serialized)).

## Public API

> **Normative — the root entry point is complete.** Every name this specification states is exported from
> `@codefast/di`, and a caller never needs a subpath to reach a name its code uses. The one group this specification
> describes without the root exporting it is the engine's own model — `Binding`, its seven member interfaces and
> `BindingSlot` ([The `Binding` discriminated union](binding.md#the-binding-discriminated-union)) — published at
> `@codefast/di/core/binding` only.

> **Normative — a subpath mirrors the source layout, and that layout is not frozen.** Every module is also published at
> its source path (`@codefast/di/core/token`, `@codefast/di/introspection/inspector`, …), resolving to the same module
> the root re-exports. Moving a module renames its specifier, so import from the root unless you are deliberately
> trimming a bundle ([why](../DECISIONS.md#every-module-is-published-at-its-source-path)).

Most subpaths also carry names the root does not re-export — the engine's collaborators and the helpers they share.
Those are implementation surface, not contract: nothing here promises their shape.

One of them is a deliberate channel: **`@codefast/di/introspection/diagnostics`** exports `RESOLUTION_DIAGNOSTICS`, the
symbol a container answers with its runtime counters — `generatedPlanCount` among them
([Code generation and Content Security Policy](container.md#code-generation-and-content-security-policy)). A counter may
be added or renamed without a rule here changing.

## License

Released under the [MIT License](../LICENSE).
