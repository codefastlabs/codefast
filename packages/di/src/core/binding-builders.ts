/**
 * The fluent chain's contract: the slot steps `bind()` offers before `to*()`, and the builder each `to*()` returns.
 */
import type { BindingTag } from "#core/tag";
import type { Token } from "#core/token";
import type {
  ActivationHandler,
  BindingConstraint,
  BindingIdentifier,
  Constructor,
  DeactivationHandler,
  ResolutionContext,
} from "#core/types";
import type { InjectableDependency, ResolvedDependencyValue } from "#injection/descriptor";

/**
 * The slot steps of the fluent chain, taken before `to*()` so the binding registers once, in its final shape.
 *
 * @since 0.3.16-canary.0
 */
export interface SlotConstrainedBuilder<Names extends string = string> {
  /** Narrows the binding to requests the predicate accepts, evaluated on every resolve. */
  when(predicate: BindingConstraint): this;
  /** Declares the binding's slot name, one of the names the token declares. */
  whenNamed(name: Names): this;
  /** Declares one criterion of the binding's slot, replacing any earlier criterion of the same key. */
  whenTagged(criterion: BindingTag): this;
  /** Keeps the binding on the default slot, the one an unconstrained request selects. */
  whenDefault(): this;
  /**
   * Makes the binding a collection member: one of several the token's `resolveAll` returns, never
   * what a single `resolve` selects, and outside slot last-wins. It keeps the default slot.
   */
  many(): this;
}

/**
 * The first step of a chain whose key is a class, which can also construct that class itself.
 *
 * @remarks A token names no class to construct, so only this chain offers `toSelf()`.
 *
 * @since 0.14.0
 */
export interface ClassBindToBuilder<Value> extends BindToBuilder<Value> {
  /** Binds the class to itself, created with the dependencies it declares. */
  toSelf(): BindingBuilder<Value>;
}

/**
 * The `bind` a container and a module builder share, so every place a binding starts is typed by one declaration.
 *
 * @remarks A class key starts a chain that can `toSelf()`; a token, or a key typed as either, starts one that cannot.
 *
 * @since 0.14.0
 */
export interface Binder {
  /**
   * Starts a binding for a class, which this form alone can bind to itself with `toSelf()`. The `to*()` step registers
   * it, in place of the one the class had, unless a name, a tag, `when()` or `many()` tells the two apart.
   */
  bind<Value>(type: Constructor<Value>): ClassBindToBuilder<Value>;
  /**
   * Starts a binding for a token. The `to*()` step registers it, in place of the one the token had, unless a name, a
   * tag, `when()` or `many()` tells the two apart.
   */
  bind<Value, Names extends string = string>(token: Token<Value, Names>): BindToBuilder<Value, Names>;
  /**
   * Starts a binding for a key typed as a token or a class. The `to*()` step registers it, in place of the one the key
   * had, unless a name, a tag, `when()` or `many()` tells the two apart.
   */
  bind<Value, Names extends string = string>(
    key: Token<Value, Names> | Constructor<Value>,
  ): BindToBuilder<Value, Names>;
}

/**
 * The first step of the fluent chain: the slot, then the `to*` strategy that registers the binding.
 *
 * @since 0.3.16-canary.0
 */
export interface BindToBuilder<Value, Names extends string = string> extends SlotConstrainedBuilder<Names> {
  /** Binds a class, created with the dependencies it declares. */
  to(type: Constructor<Value>): BindingBuilder<Value>;
  /** Binds a value that exists already, which every resolve returns. */
  toConstantValue(value: Value): ConstantBindingBuilder<Value>;
  /** Binds what a factory returns. What the factory resolves from its context stays hidden from `validate()`. */
  toDynamic(factory: (ctx: ResolutionContext) => Value): BindingBuilder<Value>;
  /**
   * Does what `toDynamic()` does, for an async factory. It takes `resolveAsync()`: a sync `resolve()` throws, unless it
   * finds a singleton that was created before.
   */
  toDynamicAsync(factory: (ctx: ResolutionContext) => Promise<Value>): BindingBuilder<Value>;
  /** Binds what a factory returns when it is called with the values of `deps`, all of which `validate()` can check. */
  toResolved<const Deps extends ReadonlyArray<InjectableDependency>>(
    factory: (...args: { [K in keyof Deps]: ResolvedDependencyValue<NoInfer<Deps>[K]> }) => Value,
    deps: Deps,
  ): BindingBuilder<Value>;
  /**
   * Does what `toResolved()` does, for an async factory. It takes `resolveAsync()`: a sync `resolve()` throws, unless
   * it finds a singleton that was created before.
   */
  toResolvedAsync<const Deps extends ReadonlyArray<InjectableDependency>>(
    factory: (...args: { [K in keyof Deps]: ResolvedDependencyValue<NoInfer<Deps>[K]> }) => Promise<Value>,
    deps: Deps,
  ): BindingBuilder<Value>;
  /** Hands each request on to another token or class, together with its name and tags. */
  toAlias(target: Token<Value> | Constructor<Value>): AliasBindingBuilder;
}

/**
 * The scope-selection step of the fluent chain, which the binding enters once registered.
 *
 * @since 0.3.16-canary.0
 */
export interface BindingBuilder<Value> {
  /** Keeps one instance in the container that has the binding, for its children too. */
  singleton(): SingletonBindingBuilder<Value>;
  /** Creates a new instance for each resolve, as happens without a scope. */
  transient(): TransientBindingBuilder<Value>;
  /** Keeps one instance in each child container. A resolve from the root throws `MissingScopeContextError`. */
  scoped(): ScopedBindingBuilder<Value>;
  /** Returns the identifier of this binding, with which `unbind()` removes it alone. */
  id(): BindingIdentifier;
}

/**
 * The fluent chain for a constant — lifecycle hooks only, since the scope is fixed.
 *
 * @since 0.3.16-canary.0
 */
export interface ConstantBindingBuilder<Value> {
  /** Runs `fn` on the value at its first resolve, and binds what it returns instead. A later call replaces `fn`. */
  onActivation(fn: ActivationHandler<Value>): SingletonLifecycleBuilder<Value>;
  /**
   * Runs `fn` on the value when the binding is removed or the container disposed, even if nothing resolved it. A later
   * call replaces `fn`.
   */
  onDeactivation(fn: DeactivationHandler<Value>): SingletonLifecycleBuilder<Value>;
  /** Returns the identifier of this binding, with which `unbind()` removes it alone. */
  id(): BindingIdentifier;
}

/**
 * The fluent chain for an alias — nothing to add, since scoping belongs to the target.
 *
 * @since 0.3.16-canary.0
 */
export interface AliasBindingBuilder {
  /** Returns the identifier of this binding, with which `unbind()` removes it alone. */
  id(): BindingIdentifier;
}

/**
 * The fluent chain after `singleton()`, where both lifecycle hooks stay available.
 *
 * @since 0.3.16-canary.0
 */
export interface SingletonBindingBuilder<Value> {
  /** Runs `fn` on the new instance, and hands out what it returns instead. A later call replaces `fn`. */
  onActivation(fn: ActivationHandler<Value>): this;
  /** Runs `fn` on the instance when the binding is removed or the container disposed. A later call replaces `fn`. */
  onDeactivation(fn: DeactivationHandler<Value>): this;
  /** Returns the identifier of this binding, with which `unbind()` removes it alone. */
  id(): BindingIdentifier;
}

/**
 * The fluent chain after `transient()`, where activation is the one lifecycle hook offered.
 *
 * @since 0.3.16-canary.0
 */
export interface TransientBindingBuilder<Value> {
  /** Runs `fn` on each new instance, and hands out what it returns instead. A later call replaces `fn`. */
  onActivation(fn: ActivationHandler<Value>): this;
  /** Returns the identifier of this binding, with which `unbind()` removes it alone. */
  id(): BindingIdentifier;
}

/**
 * The fluent chain after `scoped()`, where both lifecycle hooks stay available: a child deactivates what it cached.
 *
 * @since 0.3.16-canary.0
 */
export interface ScopedBindingBuilder<Value> {
  /** Runs `fn` on each new instance, and hands out what it returns instead. A later call replaces `fn`. */
  onActivation(fn: ActivationHandler<Value>): this;
  /**
   * Runs `fn` on an instance when the child container that keeps it is disposed, or removes the binding if it is its
   * own. A later call replaces `fn`.
   */
  onDeactivation(fn: DeactivationHandler<Value>): this;
  /** Returns the identifier of this binding, with which `unbind()` removes it alone. */
  id(): BindingIdentifier;
}

/**
 * The fluent chain a constant enters once a lifecycle hook is added.
 *
 * @since 0.3.16-canary.0
 */
export interface SingletonLifecycleBuilder<Value> {
  /** Runs `fn` on the value at its first resolve, and binds what it returns instead. A later call replaces `fn`. */
  onActivation(fn: ActivationHandler<Value>): this;
  /**
   * Runs `fn` on the value when the binding is removed or the container disposed, even if nothing resolved it. A later
   * call replaces `fn`.
   */
  onDeactivation(fn: DeactivationHandler<Value>): this;
  /** Returns the identifier of this binding, with which `unbind()` removes it alone. */
  id(): BindingIdentifier;
}
