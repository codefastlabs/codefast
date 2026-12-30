import type { BindingRegistration } from "#container/binding-chain";
import { BindingChain } from "#container/binding-chain";
import type { Binding, ConstantBinding } from "#core/binding";
import { effectiveBindingScope, NO_INSTANCE } from "#core/binding";
import type { Binder, BindToBuilder, ClassBindToBuilder } from "#core/binding-builders";
import { getOrInsertComputed } from "#core/map-upsert";
import type { AsyncModule, AsyncModuleBuilder, ModuleBuilder, SyncModule } from "#core/module";
import { isSyncModule, MODULE_SETUP } from "#core/module";
import { BindingRegistry } from "#core/registry";
import { advanceDisposeEpoch, disposeEpochRef } from "#core/state-epoch";
import type { Token } from "#core/token";
import { tokenName } from "#core/token";
import type {
  ActivationHandler,
  BindingIdentifier,
  Constructor,
  DeactivationHandler,
  Resolver,
  ResolveOptions,
} from "#core/types";
import { AsyncModuleLoadError, DisposedContainerError, RebindUnboundTokenError } from "#errors";
import { bindingSlotToResolveOptions } from "#injection/dependency-slot";
import type { ResolutionDiagnostics } from "#introspection/diagnostics";
import { RESOLUTION_DIAGNOSTICS } from "#introspection/diagnostics";
import { Inspector } from "#introspection/inspector";
import { LifecycleManager } from "#lifecycle/hooks";
import { SCOPED_MISS, ScopeManager } from "#lifecycle/scopes";
import { MetadataReaderToken } from "#metadata/reader-token";
import { defaultMetadataReader } from "#metadata/symbol-reader";
import type { MetadataReader } from "#metadata/types";
import { verifyingMetadataReader } from "#metadata/verifying-reader";
import { ROOT_BRANCH } from "#resolution/path";
import { DependencyResolver } from "#resolution/resolver";

// ── Container interface ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The public surface: binding, resolving, modules, lifecycle hooks, child scopes, and disposal. Create one with the
 * companion factory, empty or preloaded from modules.
 *
 * @since 0.3.16-canary.0
 */
export interface Container extends Resolver, Binder {
  /** Whether this container or a parent of it was disposed, after which every method but `disposeAsync()` fails. */
  readonly isDisposed: boolean;

  /**
   * Removes every binding this container has for a token, or the one an identifier names, and runs the deactivation
   * hooks of the instances it keeps of them. Does nothing when there is none.
   *
   * @throws `AsyncDeactivationError` when a hook returns a promise, which only `unbindAsync()` waits for. The binding
   * is removed all the same, and every hook has run.
   */
  unbind(tokenOrId: Token<unknown> | Constructor | BindingIdentifier): void;
  /** Does what `unbind()` does, and waits for the hooks that return a promise. */
  unbindAsync(tokenOrId: Token<unknown> | Constructor | BindingIdentifier): Promise<void>;
  /**
   * Removes every binding of this container, as `unbind()` does, and forgets its modules, those still loading included,
   * so that each can be loaded again. The bindings of a parent stay.
   *
   * @throws `AsyncDeactivationError` when a hook returns a promise, which only `unbindAllAsync()` waits for.
   */
  unbindAll(): void;
  /** Does what `unbindAll()` does, and waits for the hooks that return a promise. */
  unbindAllAsync(): Promise<void>;
  /**
   * Removes every binding this container has for a class, as `unbind()` does, and starts the one that replaces them.
   *
   * @throws `RebindUnboundTokenError` when this container has none, even if a parent does: use `bind()`.
   * @throws `AsyncDeactivationError` when a hook of an old one returns a promise: use `unbindAsync()`, then `bind()`.
   */
  rebind<Value>(type: Constructor<Value>): ClassBindToBuilder<Value>;
  /**
   * Removes every binding this container has for a token, as `unbind()` does, and starts the one that replaces them.
   *
   * @throws `RebindUnboundTokenError` when this container has none, even if a parent does: use `bind()`.
   * @throws `AsyncDeactivationError` when a hook of an old one returns a promise: use `unbindAsync()`, then `bind()`.
   */
  rebind<Value, Names extends string = string>(token: Token<Value, Names>): BindToBuilder<Value, Names>;
  /**
   * Removes every binding this container has for a key typed as a token or a class, as `unbind()` does, and starts the
   * one that replaces them.
   *
   * @throws `RebindUnboundTokenError` when this container has none, even if a parent does: use `bind()`.
   * @throws `AsyncDeactivationError` when a hook of an old one returns a promise: use `unbindAsync()`, then `bind()`.
   */
  rebind<Value, Names extends string = string>(
    key: Token<Value, Names> | Constructor<Value>,
  ): BindToBuilder<Value, Names>;

  /**
   * Sets up each module, in order, and then adds the bindings of all in one step: when a setup throws, it adds none. A
   * module that an earlier call loaded is only counted, and stays until it has been unloaded as often as it was loaded.
   */
  load(...modules: Array<SyncModule>): void;
  /**
   * Does what `load()` does, for async modules too, and waits for the setup of each before the next one starts. It waits
   * for a module that another call is still loading as well, and fails with it when the setup of that module does.
   */
  loadAsync(...modules: Array<SyncModule | AsyncModule>): Promise<void>;
  /**
   * Takes back one `load()` of each module. The last one removes the module's bindings, as `unbind()` does, and then
   * unloads what the module imported. Does nothing for a module that is neither loaded nor loading.
   *
   * @throws `AsyncDeactivationError` when a hook returns a promise, which only `unloadAsync()` waits for.
   */
  unload(...modules: Array<SyncModule>): void;
  /**
   * Does what `unload()` does, for async modules too, and waits for the hooks that return a promise. A module that is
   * still loading is waited for first.
   */
  unloadAsync(...modules: Array<SyncModule | AsyncModule>): Promise<void>;

  /**
   * Adds a hook for every binding this container has or gets for a token. It runs on each new instance, after the
   * binding's own hook, and what it returns is handed out instead. Nothing removes it.
   */
  onActivation<Value>(token: Token<Value> | Constructor<Value>, handler: ActivationHandler<Value>): void;
  /**
   * Adds a hook for every binding this container has or gets for a token. It runs on an instance when the binding is
   * removed or the container disposed, before the binding's own hook. Nothing removes it.
   */
  onDeactivation<Value>(token: Token<Value> | Constructor<Value>, handler: DeactivationHandler<Value>): void;

  /**
   * Creates a container that sees every binding of this one, can add or override its own, and keeps its own instance of
   * a scoped one. Dispose each child: disposing this container makes them fail, but runs none of their hooks.
   */
  createChild(): Container;

  /**
   * Runs the deactivation hooks of every instance this container holds, the latest first, and makes every other method
   * fail from then on. Another call returns the same promise.
   *
   * @throws The error of a hook that threw, once all have run, or an `AggregateError` of several.
   */
  disposeAsync(): Promise<void>;
  /** Does what `disposeAsync()` does, for `await using` to call at the end of its block. */
  [Symbol.asyncDispose](): Promise<void>;

  /**
   * Creates every singleton of this container that does not exist yet, so that a fault in one shows at startup. A
   * binding with a `when()` predicate is left to its first resolve.
   */
  initializeAsync(): Promise<void>;

  /**
   * Returns whether this container or a parent has a binding for a token, or one that matches `options`. A token with
   * nothing but named or tagged bindings counts too, though a `resolve()` without `options` finds none of them.
   */
  has<Names extends string = string>(
    token: Token<unknown, Names> | Constructor,
    options?: NoInfer<ResolveOptions<Names>>,
  ): boolean;
  /** Returns whether this container itself has a binding for a token, or one that matches `options`. */
  hasOwn<Names extends string = string>(
    token: Token<unknown, Names> | Constructor,
    options?: NoInfer<ResolveOptions<Names>>,
  ): boolean;
}

/**
 * What a container has to be told before it exists, as opposed to what it can be bound later.
 *
 * @since 0.6.0
 */
export interface ContainerOptions {
  /**
   * Reader the resolver consults for class metadata, replacing the decorator reader. Takes precedence over a
   * {@link MetadataReaderToken} binding, and children inherit it.
   *
   * @remarks A resolver is handed its reader when it is built, so this is the only way to give the container you are
   * creating a reader of your own.
   */
  readonly metadataReader?: MetadataReader | undefined;
}

/**
 * The factory surface the `Container` companion object exposes.
 *
 * @since 0.3.16-canary.0
 */
export interface ContainerStatic {
  /** Creates an empty container. */
  create(options?: ContainerOptions): Container;
  /** Creates a container and loads modules into it. For one with options too, call `create()` and then `load()`. */
  fromModules(...modules: Array<SyncModule>): Container;
  /** Does what `fromModules()` does, for async modules too, and waits for their setup. */
  fromModulesAsync(...modules: Array<SyncModule | AsyncModule>): Promise<Container>;
}

/**
 * The state the container functions read off a container, kept off its public surface.
 *
 * @remarks `registries` lists the container's own registry, then each ancestor's nearest first — the order every chain
 * walk reads them in.
 *
 * @since 0.14.0
 */
export interface ContainerInternals {
  readonly registries: readonly [BindingRegistry, ...Array<BindingRegistry>];
  readonly resolver: DependencyResolver;
  readonly metadataReader: MetadataReader;
  readonly lifecycle: LifecycleManager;
}

/**
 * Reads the internals of a live container `Container` created, built on first use.
 *
 * @throws `TypeError` for an object `Container` did not create, `DisposedContainerError` for a disposed chain.
 *
 * @since 0.14.0
 */
export function containerInternals(container: Container): ContainerInternals {
  return DefaultContainer.internalsOf(container);
}

/**
 * Reads the inspector of a live container `Container` created, built on first use.
 *
 * @throws `TypeError` for an object `Container` did not create, `DisposedContainerError` for a disposed chain.
 *
 * @since 0.14.0
 */
export function containerInspector(container: Container): Inspector {
  return DefaultContainer.inspectorOf(container);
}

/** Bindings owing a deactivation, each followed by the instance it is owed for. */
type DeactivationPairs = ReadonlyArray<unknown>;
const NO_DEACTIVATION_PAIRS: DeactivationPairs = Object.freeze([]);

// ── Module bookkeeping ───────────────────────────────────────────────────────────────────────────────────────────────

/** Where the chains of one module register: in the container's registry only from its first load that ends well. */
interface ModuleRegistration extends BindingRegistration {
  readonly moduleBindingIds: Array<BindingIdentifier>;
  staged: Array<Binding> | undefined;
  orphaned: Map<BindingIdentifier, Binding> | undefined;
}

/** A module that a container has loaded or is loading. It goes when no call and no other module holds it any more. */
interface LoadedModule {
  readonly module: SyncModule | AsyncModule;
  readonly registration: ModuleRegistration;
  /** How many calls have loaded it, less those that an unload has taken back. */
  loads: number;
  /** An entry for each call under way that holds it: the importing module for an `import()`, else `undefined`. */
  readonly pins: Array<LoadedModule | undefined>;
  readonly importers: Set<LoadedModule>;
  /** What it has imported, unloaded since or not: a load waits for these too. */
  readonly imports: Set<LoadedModule>;
  setup: "new" | "running" | "ended";
  /** Resolves, never rejects, when an asynchronous load has set it up and the hooks have run that this led to. */
  settling: Promise<void> | undefined;
  /** What its setup threw, with its place among all that have failed here. */
  failure: { readonly error: unknown; readonly order: number } | undefined;
  /** What hooks threw that ran as its setup ended, for the calls that wait for that to tell. */
  readonly hookErrors: Array<unknown>;
  hasGone: boolean;
}

/** A `load()`, a `loadAsync()` or an `import()` that has yet to end. */
interface ModuleCall {
  /** The module that imports, which is to hold what the call loads. */
  readonly importer: LoadedModule | undefined;
  /** What it is to load, in order, each with how many of its callers have not unloaded it since. */
  readonly listed: Map<SyncModule | AsyncModule, number>;
  /** What it holds of that by now: a module from its turn on, and none that it has given back. */
  readonly held: Map<SyncModule | AsyncModule, LoadedModule>;
  /** What it has waited for, unloaded since or not. */
  readonly awaited: Set<LoadedModule>;
  /** What another `loadAsync()` of the same modules waits for, as long as this one still loads them all. */
  outcome: Promise<void> | undefined;
}

/** What a container keeps of its modules. */
interface ModuleTables {
  /** Every module that it has loaded or is loading. */
  readonly all: Set<LoadedModule>;
  /** Those of them that the next load finds. One that has failed is among them until a call is about to report it. */
  readonly current: Map<SyncModule | AsyncModule, LoadedModule>;
  /** The calls under way that a caller has made, by module. */
  readonly calls: Map<SyncModule | AsyncModule, Set<ModuleCall>>;
  /** The ones that had to return before they could end. */
  readonly returnedCalls: Set<ModuleCall>;
  failedSetups: number;
}

// ── DefaultContainer ─────────────────────────────────────────────────────────────────────────────────────────────────

class DefaultContainer implements Container {
  #disposed = false;
  // The dispose epoch at which this child's chain was last confirmed live. Every dispose anywhere
  // bumps the epoch, so an unchanged epoch means no ancestor closed since — the chain needs no walk.
  #liveGeneration = -1;
  // The one teardown run — every disposeAsync() call returns it once it exists.
  #disposePromise: Promise<void> | undefined;
  readonly #registry: BindingRegistry;
  readonly #scope: ScopeManager;
  readonly #lifecycle: LifecycleManager;
  #resolver!: DependencyResolver;
  // Whether the reader came from `ContainerOptions` here or on an ancestor, which no token binding may override.
  #hasConfiguredReader = false;
  // Built on the first introspecting call — a container that only binds and resolves never needs it.
  #inspector: Inspector | undefined;
  // Built on the first container function that reads it; every field it holds is fixed once the container exists.
  #internals: ContainerInternals | undefined;
  readonly #parent: DefaultContainer | undefined;

  // Allocated by the first load: a container for one request has no modules, and is made for each.
  #modules: ModuleTables | undefined;
  // One shared registration for every chain this container's own `bind()` creates.
  #registration: BindingRegistration | undefined;
  // Bindings that no resolve finds but that still owe a teardown, by id: those a plain last-wins bind displaced, and
  // those of a module that goes, until its hooks have run. An unbind of the id or the end of the module drains one,
  // and dispose runs a constant's hook, which neither the registry nor the cache holds.
  #orphanedBindings: Map<BindingIdentifier, Binding> | undefined;

  constructor(parent?: DefaultContainer, options?: ContainerOptions) {
    // oxlint-disable-next-line typescript/unbound-method -- installed as this instance's own method, so `this` is it
    this.resolve = parent === undefined ? DefaultContainer.#rootResolve : DefaultContainer.#childResolve;
    this.#parent = parent;
    this.#registry = new BindingRegistry();
    this.#scope = new ScopeManager(parent !== undefined);
    this.#lifecycle = new LifecycleManager();
    this.#initResolver(options?.metadataReader);
  }

  #getInspector(): Inspector {
    return (this.#inspector ??= new Inspector(
      this.#registry,
      this.#scope,
      this.#parent !== undefined,
      () => this.#disposed,
    ));
  }

  [RESOLUTION_DIAGNOSTICS](): ResolutionDiagnostics {
    const resolverCaches = this.#resolver.describeCaches();
    const builtSubsystems: Array<string> = [];
    if (this.#inspector !== undefined) {
      builtSubsystems.push("container.inspector");
    }
    if (this.#modules !== undefined) {
      builtSubsystems.push("container.moduleTables");
    }
    if (this.#registry.isRecordMapBuilt) {
      builtSubsystems.push("registry.records");
    }
    if (this.#registry.isIdIndexBuilt) {
      builtSubsystems.push("registry.idIndex");
    }
    if (this.#registry.isTaggedIndexBuilt) {
      builtSubsystems.push("registry.taggedIndex");
    }
    if (this.#scope.isScopedCacheBuilt) {
      builtSubsystems.push("scope.scoped");
    }
    if (this.#lifecycle.isActivationTableBuilt) {
      builtSubsystems.push("lifecycle.activationHooks");
    }
    builtSubsystems.push(...resolverCaches.builtSubsystems);
    return { ...resolverCaches, scopedInstanceCount: this.#scope.scopedCount, builtSubsystems };
  }

  #initResolver(configuredReader: MetadataReader | undefined): void {
    const parent = this.#parent;
    this.#hasConfiguredReader = configuredReader !== undefined || (parent !== undefined && parent.#hasConfiguredReader);
    const metadataReader = verifyingMetadataReader(
      configuredReader ?? (parent === undefined ? defaultMetadataReader : parent.#readerForChild()),
    );
    const parentResolver = parent === undefined ? undefined : parent.#resolver;
    this.#resolver = new DependencyResolver(
      this.#registry,
      this.#scope,
      this.#lifecycle,
      metadataReader,
      this,
      parentResolver,
    );
  }

  /** What a container being constructed under this one inherits: a configured reader, else one bound here, else this one's. */
  #readerForChild(): MetadataReader {
    if (!this.#hasConfiguredReader && this.#registry.has(MetadataReaderToken)) {
      try {
        return this.#resolver.resolve(MetadataReaderToken, undefined, []);
      } catch {
        // An unresolvable reader binding is not worth failing a child over.
      }
    }
    return this.#resolver.metadataReader;
  }

  /** One reader per container, fixed when its resolver was built — so every path agrees on it. */
  #getMetadataReader(): MetadataReader {
    return this.#resolver.metadataReader;
  }

  get isDisposed(): boolean {
    return this.#isChainDisposed();
  }

  // ── Binding ────────────────────────────────────────────────────────────────────────────────────────────────────────

  bind<Value>(type: Constructor<Value>): ClassBindToBuilder<Value>;
  bind<Value, Names extends string = string>(token: Token<Value, Names>): BindToBuilder<Value, Names>;
  bind<Value, Names extends string = string>(
    key: Token<Value, Names> | Constructor<Value>,
  ): BindToBuilder<Value, Names>;
  bind<Value>(key: Token<Value> | Constructor<Value>): BindingChain<Value> {
    this.#assertNotDisposed();
    return this.#createBindToBuilder(key);
  }

  /** The registration every non-module chain shares, so `bind()` allocates only the builder. */
  #ownRegistration(): BindingRegistration {
    return (this.#registration ??= {
      registry: this.#registry,
      scope: this.#scope,
      moduleBindingIds: undefined,
      onDisplaced: (binding) => {
        this.#recordDisplaced(binding);
      },
    });
  }

  // A displaced binding holding a cached instance or owing a constant's deactivation is remembered until
  // dispose, an unbind of its id or its module's unload; every other displaced binding is dropped.
  #recordDisplaced(binding: Binding): void {
    if (binding.instance !== NO_INSTANCE || this.#owesConstantDeactivation(binding)) {
      (this.#orphanedBindings ??= new Map()).set(binding.identifier, binding);
    }
  }

  #createBindToBuilder<Value>(
    token: Token<Value> | Constructor<Value>,
    registration: BindingRegistration = this.#ownRegistration(),
  ): BindingChain<Value> {
    return new BindingChain<Value>(token, registration);
  }

  unbind(tokenOrId: Token<unknown> | Constructor | BindingIdentifier): void {
    this.#assertNotDisposed();
    this.#unbindSync(tokenOrId);
  }

  /** Remove bindings from registry + scope and collect [binding, instance] pairs for deactivation. */
  #collectDeactivationPairs(tokenOrId: Token<unknown> | Constructor | BindingIdentifier): DeactivationPairs {
    if (typeof tokenOrId === "number") {
      return this.#drainSingletons(this.#removeByIds([tokenOrId]));
    }
    // Dropping the whole token in one pass: removing each binding by id instead would re-scan and
    // re-index the token's binding list once per binding.
    return this.#drainSingletons(this.#registry.removeByToken(tokenOrId));
  }

  /** Removes the bindings that ids name, and returns those that were live, or displaced and still owed a teardown. */
  #removeByIds(ids: ReadonlyArray<BindingIdentifier>): Array<Binding> {
    const removed: Array<Binding> = [];
    for (const id of ids) {
      const binding = this.#registry.removeById(id) ?? this.#retireNotLive(id);
      if (binding !== undefined) {
        removed.push(binding);
      }
    }
    return removed;
  }

  /** Retires an id the registry no longer holds, returning the displaced binding still owed a teardown. */
  #retireNotLive(id: BindingIdentifier): Binding | undefined {
    const orphaned = this.#orphanedBindings?.get(id);
    if (orphaned !== undefined) {
      this.#orphanedBindings!.delete(id);
    }
    return orphaned;
  }

  /** Drain scope entries for already-removed bindings, and pair each one that still owes a deactivation. */
  #drainSingletons(bindings: ReadonlyArray<Binding>): DeactivationPairs {
    // One flat list, allocated by the first pair owed: an unbind or rebind of a binding nothing
    // ever cached — the hot-swap shape — owes no deactivation and hands the shared empty list back.
    let pairs: Array<unknown> | undefined;
    for (let index = 0; index < bindings.length; index += 1) {
      pairs = this.#drainSingleton(bindings[index]!, pairs);
    }
    return pairs ?? NO_DEACTIVATION_PAIRS;
  }

  /** One binding's share of {@link DefaultContainer.#drainSingletons}, allocating `pairs` on the first pair owed. */
  #drainSingleton(binding: Binding, pairs: Array<unknown> | undefined): Array<unknown> | undefined {
    if (binding.instance !== NO_INSTANCE) {
      (pairs ??= []).push(binding, binding.instance);
      this.#scope.deleteSingleton(binding);
    } else if (this.#owesConstantDeactivation(binding)) {
      (pairs ??= []).push(binding, binding.value);
    }
    const scopedInstance = this.#scope.takeScoped(binding.scopedCacheKey);
    if (scopedInstance !== SCOPED_MISS) {
      (pairs ??= []).push(binding, scopedInstance);
    }
    return pairs;
  }

  /**
   * Whether a constant still owes its deactivation.
   *
   * @remarks A constant's value is handed in at bind time rather than built on demand, so its hook is
   * owed whether or not anything ever resolved it. Callers check `instance` first: a constant that
   * carries one was cached through activation and is deactivated with that value instead.
   */
  #owesConstantDeactivation(binding: Binding): binding is ConstantBinding<unknown> {
    return (
      binding.kind === "constant" &&
      (binding.deactivationHook !== undefined || this.#lifecycle.hasDeactivationHandlers(binding.token))
    );
  }

  /** Runs every pair's deactivation even when one throws, then reports what threw. */
  #deactivatePairsSync(pairs: DeactivationPairs): void {
    if (pairs.length > 0) {
      const errors: Array<unknown> = [];
      this.#runDeactivationsSync(pairs, errors);
      throwCollected(errors, HOOKS_THREW);
    }
  }

  async #deactivatePairs(pairs: DeactivationPairs): Promise<void> {
    if (pairs.length > 0) {
      const errors: Array<unknown> = [];
      await this.#runDeactivations(pairs, errors);
      throwCollected(errors, HOOKS_THREW);
    }
  }

  /** Runs every pair's deactivation even when one throws, adding what threw to `errors`. */
  #runDeactivationsSync(pairs: DeactivationPairs, errors: Array<unknown>): void {
    const reader = this.#getMetadataReader();
    const lifecycle = this.#lifecycle;
    for (let index = 0; index < pairs.length; index += 2) {
      try {
        lifecycle.runDeactivationSync(pairs[index] as Binding, pairs[index + 1], reader);
      } catch (error) {
        errors.push(error);
      }
    }
  }

  async #runDeactivations(pairs: DeactivationPairs, errors: Array<unknown>): Promise<void> {
    const reader = this.#getMetadataReader();
    const lifecycle = this.#lifecycle;
    for (let index = 0; index < pairs.length; index += 2) {
      try {
        await lifecycle.runDeactivation(pairs[index] as Binding, pairs[index + 1], reader);
      } catch (error) {
        errors.push(error);
      }
    }
  }

  #unbindSync(tokenOrId: Token<unknown> | Constructor | BindingIdentifier): void {
    this.#deactivatePairsSync(this.#collectDeactivationPairs(tokenOrId));
  }

  async unbindAsync(tokenOrId: Token<unknown> | Constructor | BindingIdentifier): Promise<void> {
    this.#assertNotDisposed();
    await this.#deactivatePairs(this.#collectDeactivationPairs(tokenOrId));
  }

  unbindAll(): void {
    this.#assertNotDisposed();
    this.#deactivatePairsSync(this.#clear());
  }

  async unbindAllAsync(): Promise<void> {
    this.#assertNotDisposed();
    await this.#deactivatePairs(this.#clear());
  }

  /** Removes every binding and forgets the modules in one step, so that a hook can already load one of them again. */
  #clear(): DeactivationPairs {
    // What a setup that still runs has staged is torn down when that ends.
    const loading = this.#modules === undefined ? [] : this.#forgetModules(this.#modules);
    const setUp = loading.filter(({ setup }) => setup === "ended");
    return [...this.#drainSingletons(this.#registry.clear()), ...setUp.flatMap((loaded) => this.#unbindModule(loaded))];
  }

  rebind<Value>(type: Constructor<Value>): ClassBindToBuilder<Value>;
  rebind<Value, Names extends string = string>(token: Token<Value, Names>): BindToBuilder<Value, Names>;
  rebind<Value, Names extends string = string>(
    key: Token<Value, Names> | Constructor<Value>,
  ): BindToBuilder<Value, Names>;
  rebind<Value>(token: Token<Value> | Constructor<Value>): BindingChain<Value> {
    this.#assertNotDisposed();
    // A lone default binding that owes no deactivation is replaced by the new chain's own
    // registration, so the swap unbinds nothing up front. Anything else is unbound first, so an
    // async deactivation throws here — before a replacement exists — exactly as `unbind()` does.
    const lone = this.#registry.getFastDefault(token);
    if (lone === undefined || lone.instance !== NO_INSTANCE || this.#owesConstantDeactivation(lone)) {
      if (!this.#registry.has(token)) {
        throw new RebindUnboundTokenError(tokenName(token));
      }
      this.#unbindSync(token);
      return this.#createBindToBuilder(token);
    }
    return new BindingChain<Value>(token, this.#rebindRegistration());
  }

  #displacingRegistration: BindingRegistration | undefined;

  /** A registration whose displaced binding is deactivated on the spot instead of kept for dispose, for `rebind`. */
  #rebindRegistration(): BindingRegistration {
    return (this.#displacingRegistration ??= {
      registry: this.#registry,
      scope: this.#scope,
      moduleBindingIds: undefined,
      // One binding at a time, so the hot-swap rebind that owes nothing allocates nothing.
      deactivateDisplaced: (binding) => {
        const pairs = this.#drainSingleton(binding, undefined);
        if (pairs !== undefined) {
          this.#deactivatePairsSync(pairs);
        }
      },
    });
  }

  // ── Module ─────────────────────────────────────────────────────────────────────────────────────────────────────────

  load(...modules: Array<SyncModule>): void {
    this.#assertNotDisposed();
    this.#loadSync(modules, undefined);
  }

  /** Loads sync modules for a caller or for the module that imports them: all of them, or none when one fails. */
  #loadSync(modules: ReadonlyArray<SyncModule | AsyncModule>, importer: LoadedModule | undefined): void {
    for (const module of modules) {
      requireSync(module);
    }
    const call = this.#openCall(modules, importer);
    for (const loaded of this.#holdInTurn(call)) {
      this.#setUpSync(loaded);
      call.awaited.add(loaded);
      if (!hasEndedWell(loaded)) {
        break;
      }
    }
    const needed = findNeeded(call);
    const errors = errorsOf(needed);
    for (const owed of this.#closeCall(call, needed)) {
      this.#runDeactivationsSync(owed, errors);
    }
    throwCollected(errors, LOAD_AND_HOOKS_THREW);
  }

  async loadAsync(...modules: Array<SyncModule | AsyncModule>): Promise<void> {
    this.#assertNotDisposed();
    // Calls that are alike are one load with several callers. Of two, an unload could end the one that the other caller
    // waits for.
    const same = this.#findCall(modules, ({ outcome }) => outcome !== undefined);
    if (same !== undefined) {
      for (const [module, callers] of same.listed) {
        same.listed.set(module, callers + 1);
      }
      await same.outcome;
      return;
    }
    const call = this.#openCall(modules, undefined);
    const { promise, resolve } = Promise.withResolvers<void>();
    call.outcome = promise;
    resolve(this.#load(call));
    await promise;
  }

  /** Does what `#loadSync()` does, for async modules too, and waits for every setup they need, whoever began it. */
  async #load(call: ModuleCall): Promise<void> {
    for (const loaded of this.#holdInTurn(call)) {
      this.#setUp(loaded);
      if (!(await awaitSetups(walk([loaded], pendingImportsOf, call.awaited)))) {
        break;
      }
    }
    const needed = findNeeded(call);
    const errors = errorsOf(needed);
    for (const owed of this.#closeCall(call, needed)) {
      await this.#runDeactivations(owed, errors);
    }
    throwCollected(errors, LOAD_AND_HOOKS_THREW);
  }

  #openCall(modules: ReadonlyArray<SyncModule | AsyncModule>, importer: LoadedModule | undefined): ModuleCall {
    const call: ModuleCall = {
      importer,
      listed: new Map(this.#isGoing(importer) ? [] : modules.map((module) => [module, 1])),
      held: new Map(),
      awaited: new Set(),
      outcome: undefined,
    };
    if (importer === undefined) {
      const { calls } = this.#moduleTables();
      for (const module of call.listed.keys()) {
        getOrInsertComputed(calls, module, () => new Set()).add(call);
      }
    }
    return call;
  }

  #moduleTables(): ModuleTables {
    return (this.#modules ??= {
      all: new Set(),
      current: new Map(),
      calls: new Map(),
      returnedCalls: new Set(),
      failedSetups: 0,
    });
  }

  /** Has a call no longer be found by these of its modules. */
  #unlist(call: ModuleCall, modules: Iterable<SyncModule | AsyncModule>): void {
    const { calls } = this.#moduleTables();
    for (const module of modules) {
      const listing = calls.get(module);
      if (listing?.delete(call) === true && listing.size === 0) {
        calls.delete(module);
      }
    }
  }

  /**
   * Whether a module that has been set up is about to go. What it imports now would only go with it, after a setup that
   * may load it once more, and so on without end. One that nobody holds is not found by the next load from then on.
   */
  #isGoing(importer: LoadedModule | undefined): boolean {
    if (importer?.setup !== "ended") {
      return false;
    }
    if (![...walk([importer], pendingImportsOf)].every(hasEndedWell)) {
      return true;
    }
    const holders = [...walk([importer], holdersOf)];
    if (holders.some(isHeldByCaller)) {
      return false;
    }
    // Found again, it would be without what it was to import, and so would those that hold it.
    for (const loaded of holders) {
      this.#forget(loaded);
    }
    return true;
  }

  /** Finds the first call under way that a caller has made for just these modules, in any order. */
  #findCall(
    modules: ReadonlyArray<SyncModule | AsyncModule>,
    isMeant: (call: ModuleCall) => boolean,
  ): ModuleCall | undefined {
    const [first] = modules;
    const calls = first === undefined ? undefined : this.#modules?.calls.get(first);
    if (calls === undefined) {
      return undefined;
    }
    const asked = new Set(modules);
    return calls
      .values()
      .find((call) => call.listed.size === asked.size && asked.isSubsetOf(call.listed) && isMeant(call));
  }

  /** Hands out the modules of a call one by one, each held by it from its turn on. */
  *#holdInTurn({ importer, listed, held }: ModuleCall): Generator<LoadedModule, void> {
    for (const module of listed.keys()) {
      // Its last setup may have unloaded the module that imports them.
      if (importer?.hasGone === true) {
        return;
      }
      const loaded = this.#findOrCreate(module);
      held.set(module, loaded);
      loaded.pins.push(importer);
      yield loaded;
    }
  }

  #findOrCreate(module: SyncModule | AsyncModule): LoadedModule {
    return getOrInsertComputed(this.#moduleTables().current, module, (key) => this.#createLoaded(key));
  }

  #createLoaded(module: SyncModule | AsyncModule): LoadedModule {
    // The container's own callback, so a binding this module displaces is kept as one displaced by `bind()` is.
    const { onDisplaced } = this.#ownRegistration();
    const loaded: LoadedModule = {
      module,
      registration: {
        registry: this.#registry,
        scope: this.#scope,
        moduleBindingIds: [],
        onDisplaced,
        staged: [],
        orphaned: undefined,
      },
      loads: 0,
      pins: [],
      importers: new Set(),
      imports: new Set(),
      setup: "new",
      settling: undefined,
      failure: undefined,
      hookErrors: [],
      hasGone: false,
    };
    this.#moduleTables().all.add(loaded);
    return loaded;
  }

  /** Runs the setup of a sync module, unless another load has. */
  #setUpSync(loaded: LoadedModule): void {
    if (loaded.setup === "new") {
      loaded.setup = "running";
      try {
        this.#applySyncModule(requireSync(loaded.module), loaded);
      } catch (error) {
        this.#noteFailure(loaded, error);
      }
      for (const owed of this.#endSetup(loaded)) {
        this.#runDeactivationsSync(owed, loaded.hookErrors);
      }
    }
  }

  /** Does what `#setUpSync()` does, for async modules too. */
  #setUp(loaded: LoadedModule): void {
    if (loaded.setup === "new") {
      loaded.setup = "running";
      // Before the setup begins, as that may load its own module again at once.
      const { promise, resolve } = Promise.withResolvers<void>();
      loaded.settling = promise;
      void this.#runSetup(loaded).then(resolve);
    }
  }

  async #runSetup(loaded: LoadedModule): Promise<void> {
    const { module } = loaded;
    try {
      if (isSyncModule(module)) {
        this.#applySyncModule(module, loaded);
      } else {
        await module[MODULE_SETUP](this.#createAsyncModuleBuilder(loaded));
      }
    } catch (error) {
      this.#noteFailure(loaded, error);
    }
    for (const owed of this.#endSetup(loaded)) {
      await this.#runDeactivations(owed, loaded.hookErrors);
    }
  }

  /** Runs a sync module's setup, or files its declarations. */
  #applySyncModule(module: SyncModule, loaded: LoadedModule): void {
    const setup = module[MODULE_SETUP];
    if (typeof setup === "function") {
      setup(this.#createModuleBuilder(loaded));
    } else {
      BindingChain.registerDeclared(setup, loaded.registration);
    }
  }

  #createModuleBuilder(loaded: LoadedModule): ModuleBuilder {
    return {
      bind: <Value>(key: Token<Value> | Constructor<Value>): BindingChain<Value> =>
        this.#createBindToBuilder(key, loaded.registration),
      import: (...modules: Array<SyncModule>): void => {
        this.#loadSync(modules, loaded);
      },
    };
  }

  #createAsyncModuleBuilder(loaded: LoadedModule): AsyncModuleBuilder {
    return {
      bind: <Value>(key: Token<Value> | Constructor<Value>): BindingChain<Value> =>
        this.#createBindToBuilder(key, loaded.registration),
      import: (...modules: Array<SyncModule | AsyncModule>): void => {
        if (loaded.setup === "running") {
          this.#startImports(modules, loaded);
        } else {
          // Nobody waits for it any more, so it is a load of its own.
          void this.#load(this.#openCall(modules, loaded));
        }
      },
    };
  }

  /** Begins the setups of what an async module imports, which a load that waits for that one waits for too. */
  #startImports(modules: ReadonlyArray<SyncModule | AsyncModule>, importer: LoadedModule): void {
    for (const module of modules) {
      // Looked at each time, since the setup of the one before may have unloaded the importing module.
      if (!importer.hasGone) {
        const imported = this.#findOrCreate(module);
        link(importer, imported);
        this.#setUp(imported);
      }
    }
  }

  #noteFailure(loaded: LoadedModule, error: unknown): void {
    const tables = this.#moduleTables();
    tables.failedSetups += 1;
    loaded.failure = { error, order: tables.failedSetups };
  }

  /** Ends the setup of a module, and hands out what is owed by all that was waiting to go until then. */
  *#endSetup(loaded: LoadedModule): Generator<DeactivationPairs, void> {
    loaded.setup = "ended";
    if (loaded.hasGone) {
      yield* this.#tearDown([loaded]);
    }
    for (const call of this.#moduleTables().returnedCalls) {
      yield* this.#closeCall(call, findNeeded(call));
    }
  }

  /**
   * Ends a call: binds what its modules have staged, or gives them back when one that it needs has failed. Hands out
   * what each module owes that goes, for the caller to run before it asks for the next.
   */
  *#closeCall(call: ModuleCall, needed: ReadonlyArray<LoadedModule>): Generator<DeactivationPairs, void> {
    const { importer, listed, held } = call;
    const { returnedCalls } = this.#moduleTables();
    if (!needed.every(hasEndedWell) || importer?.hasGone === true) {
      call.outcome = undefined;
      returnedCalls.delete(call);
      this.#forgetFailed(needed);
      const givenBack = [...held.values()].toReversed();
      held.clear();
      for (const loaded of givenBack) {
        yield* this.#release(loaded, importer);
      }
      // Only now that the hooks have run: its caller has yet to hear of the failure, and may unload the modules.
      this.#unlist(call, listed.keys());
      return;
    }
    // An import of a module that is still loading is bound with that module.
    const binds = importer?.registration.staged === undefined;
    if (binds && needed.some(({ setup }) => setup === "running")) {
      // A `load()` cannot wait for the setup that it was made in. The end of that binds what this call has loaded, or
      // gives it back.
      returnedCalls.add(call);
      return;
    }
    returnedCalls.delete(call);
    this.#unlist(call, listed.keys());
    // Less what an unload has taken back from the importing module meanwhile.
    const kept = [...held].filter(([, loaded]) => unpin(loaded, importer));
    if (binds) {
      this.#bindStaged(kept.map(([, loaded]) => loaded));
    }
    for (const [module, loaded] of kept) {
      if (importer === undefined) {
        loaded.loads += listed.get(module)!;
      } else {
        link(importer, loaded);
      }
    }
  }

  /** Binds what the modules and all they import have staged, in the order in which it was made. */
  #bindStaged(modules: ReadonlyArray<LoadedModule>): void {
    // The whole list first, since a module that is bound no longer leads to what it imports.
    const ended = [...walk(modules, stagedImportsOf)];
    const bindings: Array<Binding> = [];
    for (const { registration } of ended) {
      // One by one, as a spread of a very long list would overflow the stack.
      for (const binding of registration.staged ?? []) {
        bindings.push(binding);
      }
      registration.staged = undefined;
    }
    bindings.sort((first, second) => first.identifier - second.identifier);
    for (const binding of bindings) {
      const displaced = this.#registry.addAwaited(binding);
      if (displaced !== undefined) {
        this.#recordDisplaced(displaced);
      }
    }
  }

  /** Has whoever is told of a failure find a new setup next time, of what has failed and of all that imports it. */
  #forgetFailed(needed: ReadonlyArray<LoadedModule>): void {
    const told = new Set(needed);
    const failed = needed.filter((loaded) => !hasEndedWell(loaded));
    for (const loaded of walk(failed, ({ importers }) => importers.intersection(told))) {
      this.#forget(loaded);
    }
  }

  /** Has the next load of a module set it up anew, unless one has already. */
  #forget(loaded: LoadedModule): void {
    const { current } = this.#moduleTables();
    if (current.get(loaded.module) === loaded) {
      current.delete(loaded.module);
    }
  }

  unload(...modules: Array<SyncModule>): void {
    this.#assertNotDisposed();
    const errors: Array<unknown> = [];
    for (const loaded of this.#takeBack(modules)) {
      for (const owed of this.#release(loaded, undefined)) {
        this.#runDeactivationsSync(owed, errors);
      }
    }
    throwCollected(errors, HOOKS_THREW);
  }

  async unloadAsync(...modules: Array<SyncModule | AsyncModule>): Promise<void> {
    this.#assertNotDisposed();
    const errors: Array<unknown> = [];
    for (const loaded of this.#takeBack(modules)) {
      // What is bound goes at once, so that a load made right after this sets it up anew.
      if (loaded.registration.staged !== undefined) {
        await awaitSetups(walk([loaded], pendingImportsOf));
      }
      for (const owed of this.#release(loaded, undefined)) {
        await this.#runDeactivations(owed, errors);
      }
    }
    throwCollected(errors, HOOKS_THREW);
  }

  /**
   * Takes a load back for each time a module is listed, and returns what those had loaded, for the caller to release.
   *
   * @remarks A call that still loads the same modules is the one that is meant. Were a load of another owner taken in
   * its place, that owner would lose the module when the call fails and gives back what it holds.
   */
  #takeBack(modules: ReadonlyArray<SyncModule | AsyncModule>): ReadonlyArray<LoadedModule> {
    const areLoaded = modules.every((module) => (this.#modules?.current.get(module)?.loads ?? 0) > 0);
    // One that has failed, whether or not it has seen that yet, loads none of them. When all are loaded all the same,
    // another caller has loaded them, who may unload them now.
    const same = this.#findCall(modules, (call) => !areLoaded || findNeeded(call).every(hasEndedWell));
    return modules.flatMap((module) => (same === undefined ? this.#takeBackOne(module) : this.#withdraw(same, module)));
  }

  /** Takes back a load of a call that has ended, else one of a call under way, else what an importing module holds. */
  #takeBackOne(module: SyncModule | AsyncModule): ReadonlyArray<LoadedModule> {
    const loaded = this.#modules?.current.get(module);
    if (loaded !== undefined && loaded.loads > 0) {
      loaded.loads -= 1;
      loaded.pins.push(undefined);
      return [loaded];
    }
    const call = [...(this.#modules?.calls.get(module) ?? [])].at(-1);
    if (call !== undefined) {
      return this.#withdraw(call, module);
    }
    const importer = loaded === undefined ? undefined : [...holdersOf(loaded)].at(-1);
    if (loaded === undefined || importer === undefined) {
      return [];
    }
    if (!unpin(loaded, importer)) {
      loaded.importers.delete(importer);
    }
    loaded.pins.push(undefined);
    return [loaded];
  }

  /**
   * Takes a module back from one caller of a call, which goes on without it when that was the last. Returns what it held
   * of it then, for the one that asks to hold from now on.
   */
  #withdraw(call: ModuleCall, module: SyncModule | AsyncModule): ReadonlyArray<LoadedModule> {
    const { listed, held } = call;
    const callers = listed.get(module) ?? 0;
    if (callers > 1) {
      listed.set(module, callers - 1);
      return [];
    }
    const loaded = held.get(module);
    listed.delete(module);
    held.delete(module);
    call.outcome = undefined;
    this.#unlist(call, [module]);
    // Its hold passes to the one that asks.
    return loaded === undefined ? [] : [loaded];
  }

  /** Gives back what a call holds for `holder`, if it still does, and hands out what each module owes that goes for it. */
  #release(loaded: LoadedModule, holder: LoadedModule | undefined): Iterable<DeactivationPairs> {
    unpin(loaded, holder);
    return this.#tearDown(this.#takeOut(loaded));
  }

  /** Takes out a module that has lost a hold, if that was the last, along with those that only it held in turn. */
  #takeOut(loaded: LoadedModule): ReadonlyArray<LoadedModule> {
    const gone = findUnheld(loaded);
    for (const one of gone) {
      this.#cutOff(one);
      // Unbound with the others, but kept until its turn, so that a dispose that comes first finds what it owes.
      for (const binding of this.#removeByIds(one.registration.moduleBindingIds)) {
        this.#orphanedBindings!.set(binding.identifier, binding);
      }
    }
    return gone;
  }

  /** Has a module go: what it has staged, and what it still binds, is only kept for its teardown. */
  #cutOff(loaded: LoadedModule): void {
    const { registration } = loaded;
    const orphaned = (this.#orphanedBindings ??= new Map<BindingIdentifier, Binding>());
    for (const binding of registration.staged ?? []) {
      this.#registry.releasePlace(binding);
      orphaned.set(binding.identifier, binding);
    }
    registration.orphaned = orphaned;
    loaded.hasGone = true;
    this.#moduleTables().all.delete(loaded);
    this.#forget(loaded);
  }

  /**
   * Hands out what modules that have gone owe, for the caller to run, and gives back what they imported only after
   * their own hooks have run. One whose setup still runs is left until that ends.
   */
  *#tearDown(gone: ReadonlyArray<LoadedModule>): Generator<DeactivationPairs, void> {
    // What is left to give back, the next at the end: a call within a call would overflow the stack in a long chain.
    const left: Array<readonly [importer: LoadedModule, imported: LoadedModule]> = [];
    let going = gone;
    for (;;) {
      const ended = going.filter(({ setup }) => setup === "ended");
      for (const loaded of ended) {
        yield this.#unbindModule(loaded);
      }
      for (const loaded of ended.toReversed()) {
        for (const imported of [...loaded.imports].toReversed()) {
          left.push([loaded, imported]);
        }
      }
      const next = left.pop();
      if (next === undefined) {
        return;
      }
      const [importer, imported] = next;
      imported.importers.delete(importer);
      going = this.#takeOut(imported);
    }
  }

  /** Removes the bindings of a module that has gone, and returns what they owe. */
  #unbindModule({ registration }: LoadedModule): DeactivationPairs {
    return this.#drainSingletons(this.#removeByIds(registration.moduleBindingIds));
  }

  /** Has every module go, for a caller that sees to all that is bound. Returns those that were still loading. */
  #forgetModules({ all, calls }: ModuleTables): ReadonlyArray<LoadedModule> {
    const modules = [...all];
    const loading = modules.filter(({ registration }) => registration.staged !== undefined);
    for (const loaded of modules) {
      this.#cutOff(loaded);
    }
    for (const { listed, held } of [...calls.values()].flatMap((listing) => [...listing])) {
      listed.clear();
      held.clear();
    }
    calls.clear();
    return loading;
  }

  // ── Lifecycle hooks ────────────────────────────────────────────────────────────────────────────────────────────────

  onActivation<Value>(token: Token<Value> | Constructor<Value>, handler: ActivationHandler<Value>): void {
    this.#assertNotDisposed();
    this.#lifecycle.registerActivation(token, handler);
  }

  onDeactivation<Value>(token: Token<Value> | Constructor<Value>, handler: DeactivationHandler<Value>): void {
    this.#assertNotDisposed();
    this.#lifecycle.registerDeactivation(token, handler);
  }

  // ── Resolution ─────────────────────────────────────────────────────────────────────────────────────────────────────

  // Installed per role at construction, so a root's compiled resolve never carries the child's chain check.
  declare resolve: <Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ) => Value;

  static #rootResolve<Value, Names extends string = string>(
    this: DefaultContainer,
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Value {
    if (this.#disposed) {
      throw new DisposedContainerError();
    }
    const rootStack = this.#resolver.rootStack;
    // A resolve already holding the shared stack means this one is nested; it mints its own.
    if (rootStack.length !== 0) {
      return options === undefined
        ? this.#resolver.resolveFromContext(token, [])
        : this.#resolver.resolve(token, options, []);
    }
    if (options === undefined) {
      return this.#resolver.resolveFromContext(token, rootStack);
    }
    return this.#resolver.resolve(token, options, rootStack);
  }

  // The root's body again behind the child's check, so neither role's compiled resolve carries the other's path.
  static #childResolve<Value, Names extends string = string>(
    this: DefaultContainer,
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Value {
    this.#assertChainLive();
    const rootStack = this.#resolver.rootStack;
    if (rootStack.length !== 0) {
      return options === undefined
        ? this.#resolver.resolveFromContext(token, [])
        : this.#resolver.resolve(token, options, []);
    }
    if (options === undefined) {
      return this.#resolver.resolveFromContext(token, rootStack);
    }
    return this.#resolver.resolve(token, options, rootStack);
  }

  resolveAsync<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Promise<Value> {
    // Not `async`: the guard's throw becomes the rejection this method promises.
    try {
      this.#assertNotDisposed();
    } catch (disposedError) {
      return Promise.reject(disposedError);
    }
    if (options === undefined) {
      return this.#resolver.resolveAsyncFromRoot(token) as Promise<Value>;
    }
    return this.#resolver.resolveAsync(token, options, [], ROOT_BRANCH);
  }

  resolveOptional<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Value | undefined {
    this.#assertNotDisposed();
    const rootStack = this.#resolver.rootStack;
    return rootStack.length === 0
      ? this.#resolver.resolveOptional(token, options, rootStack)
      : this.#resolver.resolveOptional(token, options, []);
  }

  resolveOptionalAsync<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Promise<Value | undefined> {
    try {
      this.#assertNotDisposed();
    } catch (disposedError) {
      return Promise.reject(disposedError);
    }
    return this.#resolver.resolveOptionalAsync(token, options, [], ROOT_BRANCH);
  }

  resolveAll<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): ReadonlyArray<Value> {
    this.#assertNotDisposed();
    const rootStack = this.#resolver.rootStack;
    if (options === undefined && rootStack.length === 0) {
      return this.#resolver.resolveRootCollection(token);
    }
    return rootStack.length === 0
      ? this.#resolver.resolveAll(token, options, rootStack)
      : this.#resolver.resolveAll(token, options, []);
  }

  resolveAllAsync<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Promise<ReadonlyArray<Value>> {
    try {
      this.#assertNotDisposed();
    } catch (disposedError) {
      return Promise.reject(disposedError);
    }
    if (options === undefined) {
      return this.#resolver.resolveRootCollectionAsync(token);
    }
    return this.#resolver.resolveAllAsync(token, options, [], ROOT_BRANCH);
  }

  // ── Child ──────────────────────────────────────────────────────────────────────────────────────────────────────────

  createChild(): Container {
    this.#assertNotDisposed();
    const child = new DefaultContainer(this);
    // Born confirmed live: the parent's chain was checked just above, so the child's first read skips the walk.
    child.#liveGeneration = disposeEpochRef.value;
    return child;
  }

  // ── Dispose ────────────────────────────────────────────────────────────────────────────────────────────────────────

  disposeAsync(): Promise<void> {
    // One teardown, shared: a second caller awaits the same run instead of returning early while
    // hooks from the first are still executing.
    return (this.#disposePromise ??= this.#runDispose());
  }

  async #runDispose(): Promise<void> {
    this.#disposed = true;
    // Before anything is awaited, so that a load that ends meanwhile binds nothing, and a setup tears down only what it
    // binds from now on.
    if (this.#modules !== undefined) {
      this.#forgetModules(this.#modules);
    }
    let orphaned: ReadonlyArray<Binding> | undefined;
    if (this.#orphanedBindings !== undefined) {
      orphaned = [...this.#orphanedBindings.values()];
      this.#orphanedBindings.clear();
    }
    // Refuses new materializations immediately; in-flight ones are drained just below.
    this.#scope.markClosed();
    // Descendants read this to learn their chain closed — a resolve through a disposed ancestor is refused.
    advanceDisposeEpoch();
    await this.#scope.settleInflight();

    const reader = this.#getMetadataReader();
    const errors: Array<unknown> = [];
    // A scoped instance may hold this container's singletons and never the reverse, so it goes first, latest first.
    const scopedTeardown = this.#scope.deactivateScoped(errors);
    if (scopedTeardown !== undefined) {
      await scopedTeardown;
    }
    // Iterate a copy: a deactivation handler is user code, and the live list is what
    // materializing or dropping a singleton mutates. Reverse materialization order, so a
    // dependent tears down before the dependencies it may still reach through.
    const cached = this.#scope.cachedSingletons().slice();
    for (let index = cached.length - 1; index >= 0; index -= 1) {
      const binding = cached[index]!;
      try {
        await this.#lifecycle.runDeactivation(binding, binding.instance, reader);
      } catch (error) {
        errors.push(error);
      }
    }
    // A constant never reaches the singleton cache unless activation put it there, so its hook is
    // owed from the registry instead — and only a container that has held one pays for looking.
    if (this.#registry.hasHeldConstantBinding) {
      for (const binding of this.#registry.allBindings()) {
        if (binding.instance === NO_INSTANCE && this.#owesConstantDeactivation(binding)) {
          try {
            await this.#lifecycle.runDeactivation(binding, binding.value, reader);
          } catch (error) {
            errors.push(error);
          }
        }
      }
    }

    // Constants a plain last-wins bind() displaced left the registry with their hook still owed, and those of a load
    // that had yet to end never were in it. One whose activation cached an instance was drained above.
    if (orphaned !== undefined) {
      for (const binding of orphaned) {
        if (binding.instance === NO_INSTANCE && this.#owesConstantDeactivation(binding)) {
          try {
            await this.#lifecycle.runDeactivation(binding, binding.value, reader);
          } catch (error) {
            errors.push(error);
          }
        }
      }
    }

    this.#scope.clearAll();
    throwCollected(errors, "disposeAsync() completed, but deactivation hooks threw");
  }

  [Symbol.asyncDispose](): Promise<void> {
    return this.disposeAsync();
  }

  // ── Initialization ─────────────────────────────────────────────────────────────────────────────────────────────────

  async initializeAsync(): Promise<void> {
    this.#assertNotDisposed();
    const allBindings = this.#registry.allBindings();
    for (const binding of allBindings) {
      if (binding.kind === "alias") {
        continue;
      }
      const scope = effectiveBindingScope(binding);
      if (scope === "singleton" && binding.instance === NO_INSTANCE) {
        if (binding.predicate !== undefined) {
          continue;
        }
        // A constant is already its own instance, so only an activation hook gives the warm-up
        // something to run — and a container-level hook counts as one just as a per-binding hook does.
        if (
          binding.kind === "constant" &&
          binding.activationHook === undefined &&
          !this.#lifecycle.hasActivationHandlers(binding.token)
        ) {
          continue;
        }
        // Warm the binding itself — re-selecting by its own criteria could pick a different
        // candidate whose criteria are a subset of them.
        const slotOptions = bindingSlotToResolveOptions(binding.slot);
        await this.#resolver.warmBindingAsync(binding, slotOptions);
      }
    }
  }

  // ── Introspection ──────────────────────────────────────────────────────────────────────────────────────────────────

  has<Names extends string = string>(
    token: Token<unknown, Names> | Constructor,
    options?: NoInfer<ResolveOptions<Names>>,
  ): boolean {
    this.#assertNotDisposed();
    return this.#hasInChain(token, options);
  }

  // Recurses through the parent's registry, not its public `has`, so a live child answers even when
  // an ancestor is disposed — the disposed-guard belongs on the entry point, not every chain hop.
  #hasInChain<Names extends string = string>(
    token: Token<unknown, Names> | Constructor,
    options: NoInfer<ResolveOptions<Names>> | undefined,
  ): boolean {
    if (this.#getInspector().hasOwn(token, options)) {
      return true;
    }
    const parent = this.#parent;
    return parent !== undefined && parent.#hasInChain(token, options);
  }

  hasOwn<Names extends string = string>(
    token: Token<unknown, Names> | Constructor,
    options?: NoInfer<ResolveOptions<Names>>,
  ): boolean {
    this.#assertNotDisposed();
    return this.#getInspector().hasOwn(token, options);
  }

  // Public statics of an unexported class: only this module's container functions can call them.
  static internalsOf(container: Container): ContainerInternals {
    const live = DefaultContainer.#live(container);
    return (live.#internals ??= {
      registries: [live.#registry, ...live.#ancestorRegistries()],
      resolver: live.#resolver,
      metadataReader: live.#getMetadataReader(),
      lifecycle: live.#lifecycle,
    });
  }

  static inspectorOf(container: Container): Inspector {
    return DefaultContainer.#live(container).#getInspector();
  }

  static #live(container: Container): DefaultContainer {
    if (!(#registry in container)) {
      throw new TypeError("Expected a container created by Container.create().");
    }
    container.#assertNotDisposed();
    return container;
  }

  /** The registries above this container, nearest first — the order every chain walk reads them in. */
  #ancestorRegistries(): Array<BindingRegistry> {
    const registries: Array<BindingRegistry> = [];
    for (let ancestor = this.#parent; ancestor !== undefined; ancestor = ancestor.#parent) {
      registries.push(ancestor.#registry);
    }
    return registries;
  }

  // ── Internal ───────────────────────────────────────────────────────────────────────────────────────────────────────

  // Two field reads and no epoch on a live root. This and `#assertChainLive` each stay under V8's small-function
  // size, so every entry point inlines both outright; the walk and the throw sit in `#confirmChainLive`.
  #assertNotDisposed(): void {
    if (this.#disposed || this.#parent !== undefined) {
      this.#assertChainLive();
    }
  }

  // An unchanged dispose epoch means no container anywhere closed since this chain was last confirmed live;
  // every dispose advances it, this container's own included, so a disposed container always reaches the walk.
  #assertChainLive(): void {
    if (disposeEpochRef.value !== this.#liveGeneration) {
      this.#confirmChainLive();
    }
  }

  #confirmChainLive(): void {
    if (this.#isChainDisposed()) {
      throw new DisposedContainerError();
    }
    this.#liveGeneration = disposeEpochRef.value;
  }

  // Whether this container or any ancestor is disposed — the plain walk, taken only on the cold refresh
  // and by the `isDisposed` getter, so it needs no memo of its own.
  #isChainDisposed(): boolean {
    if (this.#disposed) {
      return true;
    }
    const parent = this.#parent;
    return parent !== undefined && parent.#isChainDisposed();
  }
}

function requireSync(module: SyncModule | AsyncModule): SyncModule {
  if (!isSyncModule(module)) {
    throw new AsyncModuleLoadError(module.name);
  }
  return module;
}

/**
 * Hands out modules, each followed by what `next` leads to from it, and none twice.
 *
 * @remarks It asks for what comes next only once the caller is done with a module, which may have waited for its setup.
 */
function* walk(
  modules: Iterable<LoadedModule>,
  next: (loaded: LoadedModule) => Iterable<LoadedModule>,
  found: Set<LoadedModule> = new Set<LoadedModule>(),
): Generator<LoadedModule, void> {
  const path = [modules[Symbol.iterator]()];
  for (let last = path.at(-1); last !== undefined; last = path.at(-1)) {
    const { done, value: loaded } = last.next();
    if (done === true) {
      path.pop();
    } else if (!found.has(loaded)) {
      found.add(loaded);
      yield loaded;
      path.push(next(loaded)[Symbol.iterator]());
    }
  }
}

/** What a module needs that may still fail: nothing once it is bound. */
function pendingImportsOf({ imports, registration }: LoadedModule): Iterable<LoadedModule> {
  return registration.staged === undefined ? [] : imports;
}

/** What is bound with a module: what it imports, less what has been unloaded since. */
function stagedImportsOf(loaded: LoadedModule): Iterable<LoadedModule> {
  return [...pendingImportsOf(loaded)].filter(({ importers }) => importers.has(loaded));
}

/** What has to end well for a call to do so. For the import of a module still loading, its own load sees to the rest. */
function findNeeded({ importer, awaited }: ModuleCall): ReadonlyArray<LoadedModule> {
  return importer?.registration.staged === undefined ? [...walk(awaited, pendingImportsOf)] : [...awaited];
}

function link(importer: LoadedModule, imported: LoadedModule): void {
  importer.imports.add(imported);
  imported.importers.add(importer);
}

/** Has a holder give up what it holds of a module in a call under way, and returns whether it did hold it. */
function unpin({ pins }: LoadedModule, holder: LoadedModule | undefined): boolean {
  const at = pins.indexOf(holder);
  return at !== -1 && pins.splice(at, 1).length > 0;
}

function hasEndedWell({ failure, hookErrors }: LoadedModule): boolean {
  return failure === undefined && hookErrors.length === 0;
}

/** Waits for the setups of modules, and returns whether all have ended well. */
async function awaitSetups(modules: Iterable<LoadedModule>): Promise<boolean> {
  let haveAllEndedWell = true;
  for (const loaded of modules) {
    // One without a promise that has yet to end runs further up the stack, and has ended when this goes on.
    await loaded.settling;
    haveAllEndedWell &&= hasEndedWell(loaded);
  }
  return haveAllEndedWell;
}

/** What a call throws that needs the modules: what the first setup to fail threw, then what the hooks did. */
function errorsOf(modules: ReadonlyArray<LoadedModule>): Array<unknown> {
  const [first] = modules.flatMap(({ failure }) => failure ?? []).toSorted((one, other) => one.order - other.order);
  const hookErrors = modules.flatMap((loaded) => loaded.hookErrors);
  return first === undefined ? hookErrors : [first.error, ...hookErrors];
}

function isHeldByCaller({ loads, pins }: LoadedModule): boolean {
  return loads > 0 || pins.includes(undefined);
}

/**
 * Finds what nothing holds any more now that a module has lost a hold: none while a caller holds it, if only through
 * others, else that one and those that import each other with it, along the imports from there.
 */
function findUnheld(loaded: LoadedModule): ReadonlyArray<LoadedModule> {
  const unheld = new Set<LoadedModule>();
  for (const one of walk([loaded], holdersOf)) {
    // One that has gone still holds what it imports, until its hooks have run.
    if (isHeldByCaller(one) || one.hasGone) {
      return [];
    }
    unheld.add(one);
  }
  // Not `intersection()`, which hands out the smaller set in its own order.
  return [...walk(unheld, ({ imports }) => [...imports].filter((imported) => unheld.has(imported)))];
}

/** The modules that have imported a module, and those with an `import()` of it under way. */
function* holdersOf({ importers, pins }: LoadedModule): Generator<LoadedModule, void> {
  yield* importers;
  for (const holder of pins) {
    if (holder !== undefined) {
      yield holder;
    }
  }
}

const HOOKS_THREW = "unbind completed, but deactivation hooks threw";
const LOAD_AND_HOOKS_THREW = "module load failed, and deactivation hooks threw";

/** Reports collected hook failures once teardown finished: the one error as itself, several aggregated. */
function throwCollected(errors: ReadonlyArray<unknown>, message: string): void {
  if (errors.length === 0) {
    return;
  }
  if (errors.length === 1) {
    throw errors[0];
  }
  throw new AggregateError(errors, message);
}

// ── Container static ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The companion factory that creates containers, empty or preloaded from modules.
 *
 * @since 0.3.16-canary.0
 */
export const Container: ContainerStatic = {
  create(options?: ContainerOptions): Container {
    return new DefaultContainer(undefined, options);
  },

  // Variadic modules leave no room for an options argument. A container that needs both is
  // `Container.create(options)` followed by `load(...)`, which is what these two do anyway.
  fromModules(...modules: Array<SyncModule>): Container {
    const container = new DefaultContainer();
    container.load(...modules);
    return container;
  },

  async fromModulesAsync(...modules: Array<SyncModule | AsyncModule>): Promise<Container> {
    const container = new DefaultContainer();
    await container.loadAsync(...modules);
    return container;
  },
};
