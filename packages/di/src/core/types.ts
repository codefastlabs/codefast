import type { Constructor } from "#core/constructor-type";
import type { BindingTag, TagKeyMask } from "#core/tag";
import type { Token } from "#core/token";

// Re-exported so the vocabulary reads from one specifier.
export type { Constructor } from "#core/constructor-type";
export type { BindingTag, TagKey, TagKeyMask } from "#core/tag";

/**
 * Token or class constructor used as a binding / injection / resolve key.
 *
 * @since 0.3.16-canary.0
 */
export type DependencyKey = Token<unknown> | Constructor;

// ── BindingScope ─────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The lifetime a binding's instances are cached under.
 *
 * @since 0.3.16-canary.0
 */
export type BindingScope = "singleton" | "transient" | "scoped";

// ── BindingIdentifier ────────────────────────────────────────────────────────────────────────────────────────────────

declare const BINDING_ID_BRAND: unique symbol;
/**
 * A branded number that uniquely identifies one binding for the life of the process.
 *
 * @remarks Minted from a counter, never parsed or displayed as an identity: the brand is what makes
 * it opaque, and a number costs a plain bind nothing where a string cost it an allocation.
 *
 * @since 0.3.16-canary.0
 */
export type BindingIdentifier = number & { readonly [BINDING_ID_BRAND]: true };

// ── BindingKind ──────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The strategy a binding produces values with, set by the `to*()` call that created it.
 *
 * @since 0.3.16-canary.0
 */
export type BindingKind = "class" | "dynamic" | "dynamic-async" | "resolved" | "resolved-async" | "constant" | "alias";

// ── Handlers ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A hook that runs after an instance is created and returns the instance to hand out.
 *
 * @since 0.3.16-canary.0
 */
export type ActivationHandler<Value> = (ctx: ResolutionContext, instance: Value) => Value | Promise<Value>;

/**
 * A hook that runs when a cached instance is released from its scope.
 *
 * @since 0.3.16-canary.0
 */
export type DeactivationHandler<Value> = (instance: Value) => void | Promise<void>;

// ── ResolveOptions ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Slot-selection criteria — a name and tags — that narrow which binding a resolve call matches.
 *
 * @since 0.3.16-canary.0
 */
export interface ResolveOptions<Names extends string = string> {
  /**
   * The slot name a binding declared with `whenNamed`.
   *
   * @remarks Narrowed to the names the token declares, so a request cannot ask for a name no
   * binding could carry; a token declaring none takes any string.
   */
  name?: Names | undefined;
  /**
   * Single-tag shorthand, equivalent to listing the one pair in `tags`.
   *
   * @remarks Reaches the same tagged index, so choosing it costs nothing. `InjectOptions` accepts it
   * too and folds it into `tags`. Only `tags` expresses a request for more than one tag.
   */
  tag?: BindingTag | undefined;
  tags?: ReadonlyArray<BindingTag> | undefined;
}

// ── ResolutionFrame ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * One entry of the resolution stack: the token, scope, binding, and slot being resolved.
 *
 * @since 0.3.16-canary.0
 */
export interface ResolutionFrame {
  /** The token or class this frame resolves — what a constraint compares, since display names may repeat. */
  readonly token: DependencyKey;
  readonly tokenName: string;
  readonly scope: BindingScope;
  readonly bindingId: BindingIdentifier;
  readonly kind: BindingKind;
  readonly slot: {
    readonly name: string | undefined;
    readonly tags: ReadonlyArray<BindingTag>;
    readonly keyMask: TagKeyMask;
  };
}

// ── ConstraintContext ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The resolution-time view — path, stack, parent, and ancestors — a `BindingConstraint` inspects.
 *
 * @since 0.3.16-canary.0
 */
export interface ConstraintContext {
  readonly resolutionPath: ReadonlyArray<string>;
  readonly resolutionStack: ReadonlyArray<ResolutionFrame>;
  readonly parent: ResolutionFrame | undefined;
  /** Every frame above `parent`, root first. The parent itself is not among them. */
  readonly ancestors: ReadonlyArray<ResolutionFrame>;
  /** Readonly because one frozen object answers every resolve of a slot — a write would throw. */
  readonly currentResolveOptions: Readonly<ResolveOptions> | undefined;
}

/**
 * The predicate `when()` selects a binding by, and the shape every `when*` helper returns.
 *
 * @since 0.6.0
 */
export type BindingConstraint = (ctx: ConstraintContext) => boolean;

// ── Resolver ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The resolve methods a container and a factory's resolution context share.
 *
 * @remarks One declaration for both, so a slot name narrows the same way wherever a token is resolved.
 *
 * @since 0.14.0
 */
export interface Resolver {
  /**
   * Returns the value of a token, creating it when its scope holds none. Without `options`, a binding with a name or a
   * tag is not considered.
   *
   * @throws `TokenNotBoundError` when nothing is bound to the token, here or in a parent.
   * @throws `NoMatchingBindingError` when something is, but none of it matches `options`.
   * @throws `AmbiguousBindingError` when several bindings match and none is more specific.
   * @throws `AsyncResolutionError` when an async factory has to run for it: use `resolveAsync()`.
   * @throws `AsyncActivationError` when a hook that has to run returns a promise: use `resolveAsync()`.
   */
  resolve<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Value;
  /**
   * Does what `resolve()` does, and waits for the async factories and hooks that have to run. Calls that ask for a
   * singleton while it is being created share it.
   */
  resolveAsync<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Promise<Value>;
  /** Does what `resolve()` does, but returns `undefined` when nothing is bound or nothing matches `options`. */
  resolveOptional<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Value | undefined;
  /** Does what `resolveOptional()` does, and waits for the async factories and hooks that have to run. */
  resolveOptionalAsync<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Promise<Value | undefined>;
  /**
   * Returns the values of all bindings of a token, the nearest container's first: with `options` those that match, and
   * without them the named and tagged ones too. The array is empty when there is none.
   */
  resolveAll<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): ReadonlyArray<Value>;
  /** Does what `resolveAll()` does, and waits for the async factories and hooks that have to run. */
  resolveAllAsync<Value, Names extends string = string>(
    token: Token<Value, Names> | Constructor<Value>,
    options?: NoInfer<ResolveOptions<Names>>,
  ): Promise<ReadonlyArray<Value>>;
}

// ── ResolutionContext ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The container view a dynamic factory or activation handler resolves further dependencies through.
 *
 * @since 0.3.16-canary.0
 */
export interface ResolutionContext extends Resolver {
  readonly graph: ConstraintContext;
}

// ── TokenValue ───────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The value type a token or class constructor resolves to.
 *
 * @since 0.3.16-canary.0
 */
export type TokenValue<Type> =
  Type extends Token<infer Value> ? Value : Type extends Constructor<infer Value> ? Value : never;
