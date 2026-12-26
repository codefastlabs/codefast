# Decorator layer

**Mental model.** Decorators only _record metadata_ — which tokens a class needs, which methods are lifecycle hooks. The
container reads that metadata through a swappable port and does the actual work. Decorators are syntactic sugar; the
core container does not depend on them.

They use **standard decorators** and `Symbol.metadata`. Neither `experimentalDecorators: true` nor `reflect-metadata` is
needed ([why](../DECISIONS.md#dependencies-are-declared-on-standard-decorators-never-reflected)).

## Usage

Standard decorators **do not support parameter decorators** (TS1206), so `@injectable()` takes a **deps array** that
declares the constructor's dependencies in parameter order.

> **Normative — the deps array is checked against the constructor at compile time, in both directions.**
>
> - Each element's resolved value must match its parameter (order, `injectOptional`, `injectAll`).
> - For a **literal deps tuple the arity must match exactly** — a list longer than the constructor is rejected rather
>   than resolved and discarded.
> - Optional trailing parameters admit every arity they declare, and a rest parameter admits any list.
> - A deps array whose length the compiler cannot know skips the arity check. That spelling is also how a class
>   deliberately declares more dependencies than its constructor takes (for the dependency graph's edges); the surplus
>   values are resolved and discarded.

```ts
import { injectable, injectAll, injectOptional } from "@codefast/di";

// A class with no deps
@injectable()
class ConsoleLogger implements LoggerService {
  log(msg: string) {
    console.log(msg);
  }
}

// A class with deps — declared explicitly through the deps array
@injectable([Logger, Config])
class App {
  constructor(
    private logger: LoggerService,
    private config: AppConfig,
  ) {}
}

// Optional dependency
@injectable([Logger, Config, injectOptional(Analytics)])
class App {
  constructor(
    private logger: LoggerService,
    private config: AppConfig,
    private analytics?: AnalyticsService,
  ) {}
}

// Multi dependency — inject every binding of a token as an array
@injectable([injectAll(Plugin)])
class PluginRunner {
  constructor(private plugins: ReadonlyArray<Plugin>) {}
}
```

## Named / tagged / multi inject

`inject()`, `injectOptional()` and `injectAll()` are plain functions returning an `InjectionDescriptor`:

```ts
@injectable([inject(Logger, { name: "console" }), inject(Engine, { tag: Fuel.of("electric") })])
class Dashboard {
  constructor(
    private logger: LoggerService,
    private engine: Engine,
  ) {}
}

// Combining optional + named
@injectable([inject(Logger, { name: "file" }), injectOptional(Analytics)])
class Reporter {
  constructor(
    private logger: LoggerService,
    private analytics?: AnalyticsService,
  ) {}
}

// injectAll — inject every matching binding as a read-only array, with an optional named filter
@injectable([injectAll(Plugin), injectAll(Logger, { name: "audit" })])
class Runner {
  constructor(
    private plugins: ReadonlyArray<Plugin>,
    private auditLoggers: ReadonlyArray<LoggerService>,
  ) {}
}
```

**Type signatures.** All three take a token plus the same optional `InjectOptions`, and return an `InjectionDescriptor`:
`inject` for a required dependency, `injectOptional` returning `undefined` when there is no binding, `injectAll`
collecting every matching binding into an array.

- `InjectOptions` has three fields: `name`, `tag` (shorthand for one criterion, folded into `tags` when the descriptor
  is built — see [`ResolveOptions`](foundation-types.md#resolveoptions)), and `tags`.
- `InjectionDescriptor` is a [`DependencySlot`](foundation-types.md#dependencyslot) carrying a value type parameter —
  `multi` is `true` exactly when `injectAll` created it. It comes with the type guard `isInjectionDescriptor(value)`.

> **Exact shape:** `src/injection/descriptor.ts` — `injectAll`, `injectOptional`, `isInjectionDescriptor`,
> `InjectionDescriptor`, `InjectOptions`; `src/decorators/inject.ts` — `inject`.

### `InjectableDependency` — one element of the deps array

```ts
/**
 * A valid element in the deps array of @injectable().
 * - Token<Value>       → plain inject: resolve the token, throw if there is no binding
 * - Constructor<Value> → plain inject: resolve the class, throw if there is no binding
 * - InjectionDescriptor → decorated inject: inject(), injectOptional(), injectAll()
 *                          Use it for named/tagged/optional/multi injection
 */
type InjectableDependency<Value = unknown> = Token<Value> | Constructor<Value> | InjectionDescriptor<Value>;
```

> **Normative — normalization at decoration time.** `@injectable([...])` normalizes the whole `InjectableDependency[]`
> into `ParamMetadata[]` when the class is decorated, so the resolver only ever reads plain records:
>
> - `Token<Value>` or `Constructor<Value>` → `{ index, token, optional: false, multi: false }`
> - `InjectionDescriptor<Value>` → `{ index, token, optional, multi }` plus `name` and `tags` when it carries them — a
>   plain record, even when the descriptor came from the dual-role `inject()` function
>
> An absent `name` or `tags` is left out of the record, never set to `undefined` — the shape
> `exactOptionalPropertyTypes` expects.

`InjectableDependency` is exported from `@codefast/di` (see [Public API](README.md#public-api)).

### `InjectableOptions` and the full signature

`InjectableOptions` has two fields: `autoRegister` (the registry a class registers itself into; leave it out and it does
not self-register — see [Auto-registration](#auto-registration)) and `scope` (the scope used when self-registering,
ignored without `autoRegister`, defaulting to `"transient"`). It is exported from `@codefast/di`.

`injectable` has two overloads, each returning a class decorator: `injectable()` for a class with no deps, and
`injectable(deps, options?)`, where `deps` is a `readonly InjectableDependency[]` and `options` an `InjectableOptions`.
`options` needs `deps` beside it — `@injectable([], { autoRegister })` for a dependency-free class that self-registers.

## Inheritance — explicit, no magic

> **Normative.** Every dep must be declared explicitly — there is no implicit inheritance injection. A subclass that
> declares none of its own constructor metadata yet inherits a base that declares some — the natural
> `class Derived extends Base {}` with an implicit constructor — is **rejected with `MissingMetadataError`**, not built
> with `undefined` arguments. Give it its own `@injectable([...])` — `@injectable([])` if it really takes none — or bind
> it with `toDynamic()`/`toResolved()`. An explicit constructor alone does not help: one without parameters is rejected
> the same way, and one with parameters is rejected as any undecorated class is. A subclass whose own `@injectable([])`
> declares zero deps is built with zero arguments, as declared, and one extending a base that declares no deps needs no
> metadata of its own at all.

```ts
@injectable([Logger])
class BaseService {
  constructor(protected logger: LoggerService) {}
}

// The child redeclares everything — explicit
@injectable([Logger, UserRepo])
class UserService extends BaseService {
  constructor(
    logger: LoggerService,
    private repo: UserRepository,
  ) {
    super(logger);
  }
}
```

## MetadataReader — the port interface

**Mental model.** The container never touches `Symbol.metadata` itself. It asks a `MetadataReader` three questions about
a class — constructor deps, lifecycle methods, accessor fields — and a test can answer those questions with a fake.

The port has three methods:

| Method                           | Answers                                                                                                                               | Required? |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | :-------: |
| `getConstructorMetadata(target)` | The constructor's dependencies: a list of `ParamMetadata` — a [`DependencySlot`](foundation-types.md#dependencyslot) plus its `index` |    Yes    |
| `getLifecycleMetadata(target)`   | Two lists of method names, `postConstruct` and `preDestroy`, called in the order they appear in the class                             |    Yes    |
| `getAccessorMetadata(target)`    | The list of `@inject accessor` fields, each with `key` and `descriptor`                                                               | Optional  |

If a reader omits `getAccessorMetadata`, no class ever gets a container context opened for it, so every accessor
injection throws `MissingContainerContextError` unless the caller opens one with `runWithContainer`
([Property injection](#property-injection-through-the-accessor-field-decorator)).

> **Exact shape:** `src/metadata/types.ts` — `MetadataReader`, `ConstructorMetadata`, `ParamMetadata`,
> `LifecycleMetadata`.

### Installing your own reader

> **Normative.** The resolver is **handed** its reader when it is constructed, which happens inside the container's
> constructor. The only source resolution is guaranteed to read is therefore `ContainerOptions.metadataReader`
> ([Creating a container](container.md#creating-a-container)). This reader outranks any `MetadataReaderToken` binding,
> and children inherit it.

```ts
import { Container } from "@codefast/di";

const container = Container.create({ metadataReader: customReader });
```

### `MetadataReaderToken` — the binding, and its limits

```ts
import { MetadataReaderToken } from "@codefast/di";

const root = Container.create();
root.bind(MetadataReaderToken).toConstantValue(customReader);
const app = root.createChild(); // app's resolver is built after the binding exists → it sees the reader
```

Binding the token **on the very container you are using** is invisible to every path: the constructor already ran before
the binding existed, so the resolver keeps the default reader, and an undecorated class whose constructor declares
parameters throws `MissingMetadataError`.

> **Normative — one container, one reader.** The reader is fixed when the container's resolver is built; `validate`,
> `inspect`, `generateDependencyGraph` and `unbind*` all answer using that same reader. Introspection cannot disagree
> with resolution.

> **Normative — a reader is asked about a class once.** Every container that reads through the same reader (a child
> inherits its parent's) shares that reader's answers for the life of the process, so a reader must answer from the
> class alone — never from state that changes after the class is defined.

`MetadataReaderToken` has type `Token<MetadataReader>` and is exported from `@codefast/di`.

### `SymbolMetadataReader` — reading metadata

The default reader reads the decorators' records from the class's `Symbol.metadata` object, keyed by the native
`Symbol.metadata` when the runtime defines one and by `Symbol.for("Symbol.metadata")` otherwise — the key Babel, esbuild
and Oxc use when they lower decorators. TypeScript creates no metadata object at all on a runtime without the symbol,
which is why such a runtime installs it first ([tsconfig setup](#tsconfig-setup)).

`getConstructorMetadata(target)` only describes the constructor's dependencies; the `@inject accessor` fields come from
`getAccessorMetadata(target)`.

> **Normative — no leaking of parent metadata.** If a child extends a parent but has no `@injectable()`,
> `getConstructorMetadata` returns `undefined` for it — the parent class's metadata is never silently leaked. What the
> container then does follows [Inheritance](#inheritance--explicit-no-magic): it throws `MissingMetadataError` when the
> parent declares deps, and builds the child with no arguments when the parent declares none.

## Property injection through the `accessor` field decorator

**Mental model.** `@inject(Token) accessor field` fills a field from the container _during_ `new`, as the class's fields
initialize — so the constructor body already sees the field, and nothing outside the class has seen the instance yet.

Standard decorators support `accessor`. `@inject(token)` is a **field decorator** on an **instance `accessor`**.

```ts
@injectable()
class Dashboard {
  @inject(Logger) accessor logger!: LoggerService;
  @inject(Database) accessor db!: DatabaseService;
}
```

> **Normative — `static accessor` is not supported.** A static initializer runs when the class is defined, outside the
> reach of both `runWithContainer` and `new`. TypeScript rejects it at the decoration site (TS1240), because the
> decorator only accepts a context with `static: false`; untyped code gets `StaticMemberDecoratorError` when the
> decorator runs. On toolchains that do not invoke decorators for static fields, that error only surfaces if it runs.

The container fills the accessors before the constructor body runs and calls `@postConstruct()` after `new` returns
([the full lifecycle order](binding.md#lifecycle-hooks)). When the container builds the class, an accessor's dependency
is resolved as a dependency of that class: a `when()` constraint sees the class as its parent, and a cycle through an
accessor throws `CircularDependencyError`. An accessor built from `injectOptional()` resolves optionally. The decorator
supplies only the initial value; it does not override `get` or `set`.

### Outside a container context

If the class is `new`-ed by hand (not through the container), the accessor initializer has no container → it throws
`MissingContainerContextError`, carrying the class name (`className`) and the accessor name (`accessorName`) separately.

When other code (a router, an ORM, a test helper) owns the `new`, wrap the call site in `runWithContainer` — both it and
`getActiveContainer` are exported from `@codefast/di`:

```ts
import { runWithContainer } from "@codefast/di";

const instance = runWithContainer(container, () => new Dashboard());
```

> **Normative.**
>
> - `runWithContainer(container, fn)` makes `container` the active one while `fn` runs, and restores the previous one
>   afterwards — when `fn` throws too, and in the right order when constructions nest. It is **synchronous only**: the
>   context does not survive an `await`, and a callback returning a `Promise` is rejected by the return type (it
>   resolves to `never`).
> - `getActiveContainer()` returns the active container, or `undefined` when no context is open.
> - A hand-built instance's accessor resolves through the active container's `resolve` (or `resolveOptional`, for an
>   `injectOptional()` accessor), as any caller would. The request is top-level: a `when()` constraint sees no parent,
>   and cycle detection does not span the hand-built class.
> - Only accessor injection is bridged. Lifecycle belongs to the resolver, so a hand-built instance does **not** run
>   `@postConstruct`, and the container does not dispose it either.
> - The container opens this context itself when it constructs a class with accessor injection, so a resolve needs no
>   `runWithContainer`.

> **Exact shape:** `src/ambient-container.ts`, `src/decorators/inject.ts`.

Constructor injection is still the preferred form; property injection serves a class whose constructor a framework owns,
or one closing a dependency cycle. It goes through `accessor` only — `@inject(Logger) logger!` on a plain field is not
supported ([why](../DECISIONS.md#property-injection-goes-through-accessor-only)).

### `inject()` is dual-role

`inject()` works both as a plain function (in a deps array) and as an accessor decorator. Its return type is the
**intersection** of `InjectionDescriptor<Value>` and `ClassAccessorDecorator<unknown, Value>`. Used in a deps array,
TypeScript matches the first half; used as a decorator, it matches the second. One function, one import — there is no
separate import for either role.

> **Normative.** A toolchain transform around decorator metadata must keep `inject()`'s result a callable object, and
> code that processes a deps array checks each entry with `isInjectionDescriptor(value)` first.

## Method lifecycle decorators

`@postConstruct()` and `@preDestroy()` are method decorators on **public instance methods with a string name**; the
method name is written into `Symbol.metadata`, and nowhere else. The lifecycle manager calls a hook on the instance by
that name, so it can reach no other kind of method.

> **Normative — hook keys.** Both decorators accept only a context with `static: false`, `private: false` and a string
> `name`, so TypeScript reports a static, private (`#name`) or symbol-keyed hook at the decoration site (TS1241).
> Untyped code gets the matching error when the class is defined: `StaticMemberDecoratorError`,
> `PrivateLifecycleMethodError` or `SymbolKeyedLifecycleError`. A private hook would otherwise pass `validate` and fail
> only at resolve or dispose. To run private code, call it from a public hook.

```ts
@injectable([Config])
class DatabaseService {
  constructor(private config: AppConfig) {}

  @postConstruct()
  async initialize(): Promise<void> {
    await this.connect(this.config.dbUrl);
  }

  @preDestroy()
  async cleanup(): Promise<void> {
    await this.disconnect();
  }
}

container.bind(Database).to(DatabaseService).singleton();
```

> **Normative.**
>
> - **Several per class:** a class may have several `@postConstruct()` methods and several `@preDestroy()` methods. All
>   of them are called in declaration order (top-down). If one throws, the remaining methods are not called and the
>   error is propagated.
> - **Across an inheritance chain:** `@postConstruct()` methods run base class first, `@preDestroy()` methods derived
>   class first — teardown unwinds construction.
> - **Scope:** `@postConstruct()` runs for every scope — each time a new instance is created. `@preDestroy()` runs for a
>   `singleton` when its container is disposed or the binding unbound, and for a `scoped` instance when the child
>   container that cached it is disposed. A `transient` instance gets no `@preDestroy()`.
> - **Async contamination:** an async `@postConstruct()` forces `resolveAsync()` — async contamination spreads along the
>   entire dependency path.

## Auto-registration

**Mental model.** A class can put itself on a list at module-load time; a container later loads that list as a module.
The list is an ordinary object you create and pass around — never a global.

`@injectable()` supports `autoRegister` — a class registers itself into an **explicit registry** at module load time.
There is no global singleton.

```ts
// An explicit registry — not a global
const appRegistry = createAutoRegisterRegistry("app:Services");

@injectable([Logger, Config], { autoRegister: appRegistry, scope: "singleton" })
class UserService { ... }

@injectable([Logger], { autoRegister: appRegistry })
class PostService { ... }  // default scope: transient

const container = Container.create();
container.load(appRegistry); // binds UserService and PostService to themselves
container.unload(appRegistry); // and removes them again
```

> **Normative — the registry is a module.** `AutoRegisterRegistry` extends `SyncModule`, so it loads through `load()`
> like any other: dedup by identity, ref-counted, and torn down by `unload()` / `unloadAsync()` with every cached
> singleton deactivated. A load binds the classes registered by then — each to itself, in the scope it registered with —
> and the set one load bound is the set its unload removes. A class decorated after the registry is loaded is not bound
> by a second `load()` of it, which only adds a reference; unload it to zero and load it again.

> **Scope in auto-register.** The default is `transient`. Override it with
> `{ autoRegister: registry, scope: "singleton" | "scoped" }`.

> **Coexisting with explicit bind.** `container.bind(UserService)` after `load(appRegistry)` applies slot-aware
> last-wins — the explicit binding replaces the auto-registered one when the slot is the same.

**The `AutoRegisterRegistry` interface.** `AutoRegisterRegistry` is a `SyncModule` with two methods besides:
`register(target, scope)` — called automatically by `@injectable({ autoRegister })` — and `entries()`, returning
everything registered. `createAutoRegisterRegistry(name)` builds a fresh registry; `name` is the module's display name,
under the owner's namespace like any module's (`app:Services`).

> **Exact shape:** `src/decorators/injectable.ts`.

The registry is explicit rather than global
([why](../DECISIONS.md#auto-registration-uses-an-explicit-registry-never-a-global)).

## The decorator and helper list

| API                                | Kind                          | Target                        | Effect                                                                                                   |
| ---------------------------------- | ----------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `@injectable(deps, options?)`      | decorator                     | class                         | Writes param metadata into `Symbol.metadata`. `options.autoRegister` registers into an explicit registry |
| `inject(token, options?)`          | plain fn + accessor decorator | deps array / `accessor` field | An `InjectionDescriptor`, or injection through an accessor                                               |
| `injectOptional(token, options?)`  | plain fn                      | deps array                    | Like `inject`, but returns `undefined` when there is no binding                                          |
| `injectAll(token, options?)`       | plain fn                      | deps array                    | Resolves every matching binding into an array                                                            |
| `isInjectionDescriptor(v)`         | type guard fn                 | —                             | Checks whether a value is an `InjectionDescriptor`                                                       |
| `@postConstruct()`                 | decorator                     | method                        | Writes the method name into `Symbol.metadata` — runs after construction, before caching                  |
| `@preDestroy()`                    | decorator                     | method                        | Writes the method name into `Symbol.metadata` — runs at deactivation (singleton or scoped)               |
| `MetadataReaderToken`              | `Token<MetadataReader>`       | —                             | The token for swapping the MetadataReader in tests                                                       |
| `createAutoRegisterRegistry(name)` | fn                            | —                             | Creates the explicit registry `options.autoRegister` takes — a `SyncModule` `load()` binds               |
| `runWithContainer(c, fn)`          | fn                            | —                             | Runs `fn` with `c` active, so a hand-built instance's accessors can inject                               |
| `getActiveContainer()`             | fn                            | —                             | The container active in the current synchronous call, or `undefined`                                     |
| `SymbolMetadataReader`             | class                         | —                             | The `MetadataReader` that reads what these decorators write                                              |
| `defaultMetadataReader`            | `SymbolMetadataReader`        | —                             | The shared instance a container uses when given no reader                                                |

> **`@singleton()` and `@scoped()` do not exist.** Scope is a binding-time concern — declared at `.singleton()` /
> `.transient()` / `.scoped()` in the fluent chain. A class does not decide its own scope.

> **There are no parameter decorators.** Standard decorators do not support them (TS1206). The deps array replaces them
> entirely.

## tsconfig setup

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "NodeNext",
    "strict": true
  }
}
```

`experimentalDecorators: true` is not needed: standard decorators are TypeScript's default.

> **Normative — the program declares explicit resource management; the package does not.** The published declarations
> name `Symbol.asyncDispose`, and `await using` checks a container against `AsyncDisposable`. A Node program gets both
> from `@types/node` (`types: ["node"]`) at the [minimum version](README.md#scope-and-requirements), which loads
> TypeScript's `ESNext.Disposable` lib. Any other program adds `ESNext.Disposable` to its own `lib`. In a browser
> program it goes beside `DOM`, and there it also asserts that the targeted browsers ship explicit resource management,
> which Safari does only from 27.3 — so the `@codefast/typescript-config` presets leave it out, and a browser program on
> them keeps `skipLibCheck` on and calls `disposeAsync()`. `target: "ESNext"`, as above, loads all of `ESNext` and needs
> nothing more. Without the types, `container.d.ts` fails with TS2550 under `skipLibCheck: false`, and the program's own
> `await using` fails with TS2318 even under `skipLibCheck: true`.
>
> At runtime, `await using` needs `Symbol.asyncDispose` when `@codefast/di` is evaluated. Every supported Node line
> ships it. On a browser that does not, `disposeAsync()` still works.

> **Normative — `Symbol.metadata` must exist before a decorated class is defined.** TypeScript emits `context.metadata`
> as `undefined` on a runtime without `Symbol.metadata`, and every decorator here then throws
> `MissingDecoratorMetadataError` at the declaration. The library does not install it — the package declares no side
> effects — so an app on such a runtime installs it in a module imported first:
>
> ```ts
> (Symbol as { metadata?: symbol }).metadata ??= Symbol.for("Symbol.metadata");
> ```
>
> The widening is what lets it type-check: TypeScript declares `Symbol.metadata` `readonly`, and a `lib` without
> `ESNext.Decorators` does not declare it at all, so the bare `Symbol.metadata ??= …` compiles only in a `.js` file.
> `Symbol.for` is the key the default reader falls back to and the one esbuild emits, so every toolchain agrees on it.
> Node also cannot parse decorator syntax itself: `target: "ESNext"` leaves decorators in the output, so the code must
> go through a transpiler that lowers them (a lower `target`, Vite, esbuild, or Babel's `2023-11` decorators plugin).
