import type { ConstraintRequirement } from "#core/constraint-requirement";
import type { BindingTag } from "#core/tag";
import { slotName } from "#core/tag";
import type { BindingIdentifier, BindingScope, ResolveOptions } from "#core/types";

/**
 * The machine-readable code of every error the library throws.
 *
 * @since 0.14.0
 */
export type DiErrorCode =
  | "AMBIGUOUS_BINDING"
  | "ASYNC_ACTIVATION"
  | "ASYNC_DEACTIVATION"
  | "ASYNC_MODULE_LOAD"
  | "ASYNC_RESOLUTION"
  | "CHAIN_ALREADY_REGISTERED"
  | "CHAIN_NOT_REGISTERED"
  | "CIRCULAR_DEPENDENCY"
  | "DISPOSED_CONTAINER"
  | "EMPTY_TAG_CRITERIA"
  | "INTERNAL_ERROR"
  | "INVALID_BINDING_DECLARATION"
  | "INVALID_METADATA"
  | "MANY_BINDING_SLOT"
  | "MISSING_CONTAINER_CONTEXT"
  | "MISSING_DECORATOR_METADATA"
  | "MISSING_METADATA"
  | "MISSING_SCOPE_CONTEXT"
  | "NO_MATCHING_BINDING"
  | "PRIVATE_LIFECYCLE_METHOD"
  | "REBIND_UNBOUND_TOKEN"
  | "SCOPE_VIOLATION"
  | "SELF_BINDING_REQUIRES_CLASS"
  | "STATIC_MEMBER_DECORATOR"
  | "SYMBOL_KEYED_LIFECYCLE"
  | "TOKEN_NOT_BOUND"
  | "UNREACHABLE_CONSTRAINT"
  | "UNREACHABLE_LIFECYCLE_HOOK";

/**
 * Base class for every error the library throws, each carrying a machine-readable `code`.
 *
 * @since 0.3.16-canary.0
 */
export abstract class DiError extends Error {
  abstract readonly code: DiErrorCode;
  // Each subclass names itself with a literal: a constructor lookup per throw is what a
  // polymorphic read across every error class costs, on top of the stack capture every error pays.
  abstract override readonly name: string;
}

/**
 * An internal assertion failure — a library bug, never caller misuse.
 *
 * @since 0.3.16-canary.0
 */
export class InternalError extends DiError {
  override readonly name = "InternalError";
  readonly code = "INTERNAL_ERROR";

  constructor(message: string) {
    super(message);
  }
}

// A path of one token only repeats the name the message already opens with.
function pathSuffix(path: ReadonlyArray<string>): string {
  return path.length > 1 ? ` Path: ${path.join(" → ")}` : "";
}

/**
 * A token with no binding at all, even after walking the parent container chain.
 *
 * @since 0.3.16-canary.0
 */
export class TokenNotBoundError extends DiError {
  override readonly name = "TokenNotBoundError";
  readonly code = "TOKEN_NOT_BOUND";
  readonly tokenName: string;
  /** The token names from the outermost request down to the unbound one, which is last. */
  readonly path: ReadonlyArray<string>;

  constructor(tokenName: string, path: ReadonlyArray<string> = [tokenName]) {
    super(`No binding found for token '${tokenName}'. Did you forget container.bind(${tokenName})?${pathSuffix(path)}`);
    this.tokenName = tokenName;
    this.path = path;
  }
}

// Options carry caller values a tag may hold — a bigint or a circular object must not make the
// diagnostic itself throw and mask the real error. The reserved criterion renders as `name`.
function describeResolveOptions(options: ResolveOptions): string {
  try {
    let name = options.name;
    const criteria: Array<string> = [];
    const add = (criterion: BindingTag): void => {
      if (criterion.key === slotName) {
        name ??= String(criterion.value);
      } else {
        criteria.push(`${criterion.key.name}=${String(criterion.value)}`);
      }
    };
    if (options.tag !== undefined) {
      add(options.tag);
    }
    if (options.tags !== undefined) {
      for (const criterion of options.tags) {
        add(criterion);
      }
    }
    const display: { name?: string; tags?: Array<string> } = {};
    if (name !== undefined) {
      display.name = name;
    }
    if (criteria.length > 0) {
      display.tags = criteria;
    }
    return JSON.stringify(display) ?? "undefined";
  } catch {
    return "[unserializable options]";
  }
}

/**
 * A token that has bindings, none of whose slots match the given `ResolveOptions`.
 *
 * @since 0.3.16-canary.0
 */
export class NoMatchingBindingError extends DiError {
  override readonly name = "NoMatchingBindingError";
  readonly code = "NO_MATCHING_BINDING";
  readonly tokenName: string;
  readonly options: ResolveOptions;
  readonly availableSlots: Array<string>;
  /** The token names from the outermost request down to the unmatched one, which is last. */
  readonly path: ReadonlyArray<string>;

  constructor(
    tokenName: string,
    options: ResolveOptions,
    availableSlots: Array<string>,
    path: ReadonlyArray<string> = [tokenName],
  ) {
    const optionsString = describeResolveOptions(options);
    const slotsStr = availableSlots.join(", ");
    super(
      `No binding for '${tokenName}' matching ${optionsString}. Available slots: [${slotsStr}].${pathSuffix(path)}`,
    );
    this.tokenName = tokenName;
    this.options = options;
    this.availableSlots = availableSlots;
    this.path = path;
  }
}

/**
 * Two or more candidate bindings that matched without the more-specific rule deciding a winner.
 *
 * @since 0.3.16-canary.0
 */
export class AmbiguousBindingError extends DiError {
  override readonly name = "AmbiguousBindingError";
  readonly code = "AMBIGUOUS_BINDING";
  readonly tokenName: string;
  readonly candidateIds: ReadonlyArray<BindingIdentifier>;

  constructor(tokenName: string, candidateIds: ReadonlyArray<BindingIdentifier>) {
    super(
      `Multiple bindings for '${tokenName}' matched without a clear winner. Candidates: [${candidateIds.join(", ")}]. Ensure when() predicates are mutually exclusive.`,
    );
    this.tokenName = tokenName;
    this.candidateIds = candidateIds;
  }
}

/**
 * A dependency cycle detected along the resolution path, alias chains included.
 *
 * @since 0.3.16-canary.0
 */
export class CircularDependencyError extends DiError {
  override readonly name = "CircularDependencyError";
  readonly code = "CIRCULAR_DEPENDENCY";
  readonly cycle: Array<string>;

  constructor(cycle: Array<string>) {
    super(`Circular dependency detected: ${cycle.join(" → ")}`);
    this.cycle = cycle;
  }
}

/**
 * A sync `resolve()` of a token whose factory — or a dependency's factory — is async.
 *
 * @since 0.3.16-canary.0
 */
export class AsyncResolutionError extends DiError {
  override readonly name = "AsyncResolutionError";
  readonly code = "ASYNC_RESOLUTION";
  /** The token the caller asked for — what `resolveAsync` has to be called with. */
  readonly tokenName: string;
  /** The token whose factory is async: `tokenName` itself unless a dependency forced it. */
  readonly asyncSourceToken: string;

  constructor(tokenName: string, asyncSourceToken: string = tokenName) {
    super(
      asyncSourceToken === tokenName
        ? `Token '${tokenName}' requires async resolution because its factory is async. Use container.resolveAsync(${tokenName}).`
        : `Token '${tokenName}' requires async resolution because '${asyncSourceToken}' in its dependency chain has an async factory. Use container.resolveAsync(${tokenName}).`,
    );
    this.tokenName = tokenName;
    this.asyncSourceToken = asyncSourceToken;
  }
}

/**
 * A sync teardown — `unbind()`, `unbindAll()`, `rebind()` or `unload()` — that reached an async deactivation hook.
 *
 * @remarks By the time it is thrown every deactivation stage of the instance has run and the binding
 * is gone; only the promises the async hooks returned were left unawaited.
 *
 * @since 0.3.16-canary.0
 */
export class AsyncDeactivationError extends DiError {
  override readonly name = "AsyncDeactivationError";
  readonly code = "ASYNC_DEACTIVATION";
  readonly tokenName: string;

  constructor(tokenName: string) {
    super(
      `Token '${tokenName}' has an async deactivation hook: every hook ran, but its promise was not awaited. Use unbindAsync() or unloadAsync() instead.`,
    );
    this.tokenName = tokenName;
  }
}

/**
 * The tokens, scopes, and resolution path describing a captive-dependency violation.
 *
 * @since 0.3.16-canary.0
 */
export interface ScopeViolationDetails {
  readonly consumerToken: string;
  readonly consumerScope: BindingScope;
  readonly dependencyToken: string;
  readonly dependencyScope: BindingScope;
  readonly path: Array<string>;
}

/**
 * A captive dependency — a longer-lived binding depending on a shorter-lived one.
 *
 * @since 0.3.16-canary.0
 */
export class ScopeViolationError extends DiError {
  override readonly name = "ScopeViolationError";
  readonly code = "SCOPE_VIOLATION";
  readonly details: ScopeViolationDetails;

  constructor(details: ScopeViolationDetails) {
    super(
      `Scope violation: '${details.consumerToken}' (${details.consumerScope}) depends on '${details.dependencyToken}' (${details.dependencyScope}). Path: ${details.path.join(" → ")}`,
    );
    this.details = details;
  }
}

/**
 * A `…TaggedAll` constraint built from a criteria list with nothing in it.
 *
 * @remarks Reported where the list is passed rather than where it fails to match, because it does
 * not fail to match — "carries all of no criteria" holds for any ancestor, so the constraint quietly
 * becomes a weaker one that still outranks an unconstrained binding.
 *
 * @since 0.6.0
 */
export class EmptyTagCriteriaError extends DiError {
  override readonly name = "EmptyTagCriteriaError";
  readonly code = "EMPTY_TAG_CRITERIA";
  readonly helperName: string;

  constructor(helperName: string) {
    super(
      `${helperName}() was given no criteria. An empty list matches any ancestor, which is not what the call says — pass the criteria to require, or drop the constraint if there are none.`,
    );
    this.helperName = helperName;
  }
}

/**
 * A constraint waiting on a slot name that nothing in the container chain declares.
 *
 * @remarks A name is a bare string, so a typo produces a constraint that is never satisfied and
 * never reported. Reported by `validate()` rather than at bind time, because the binding carrying
 * the name may be registered after the constraint is built.
 *
 * @since 0.6.0
 */
export class UnreachableConstraintError extends DiError {
  override readonly name = "UnreachableConstraintError";
  readonly code = "UNREACHABLE_CONSTRAINT";
  readonly tokenName: string;
  readonly requiredName: string;
  /** The token the name was required on, or `undefined` when the constraint named no token. */
  readonly requiredTokenName: string | undefined;
  readonly helperName: string;

  constructor(tokenName: string, requirement: ConstraintRequirement) {
    const { name, helperName } = requirement;
    const requiredTokenName = requirement.token === undefined ? undefined : requirement.token.name;
    const scope = requiredTokenName === undefined ? "no binding" : `no binding for '${requiredTokenName}'`;
    const target = requiredTokenName === undefined ? "the binding it should match" : `a '${requiredTokenName}' binding`;
    super(
      `The binding for '${tokenName}' is constrained by ${helperName} waiting on the slot name '${name}', but ${scope} in this container or its ancestors declares it, so the constraint can never hold. Name the slot with .whenNamed('${name}') on ${target}, or correct the name here.`,
    );
    this.tokenName = tokenName;
    this.requiredName = name;
    this.requiredTokenName = requiredTokenName;
    this.helperName = helperName;
  }
}

/**
 * A container-level lifecycle hook whose token nothing is bound to, so it can never run.
 *
 * @remarks Hooks are keyed by token identity, which makes a class that is only ever a `to()` target
 * look like a token and match nothing. Reported by `validate()` rather than at registration, because
 * binding after registering the hook is a supported order.
 *
 * @since 0.6.0
 */
export class UnreachableLifecycleHookError extends DiError {
  override readonly name = "UnreachableLifecycleHookError";
  readonly code = "UNREACHABLE_LIFECYCLE_HOOK";
  readonly tokenName: string;
  readonly phase: "onActivation" | "onDeactivation";
  /** Nothing binds the token, or — for a deactivation hook — every binding it has is transient. */
  readonly reason: "unbound" | "no-deactivatable-binding";

  constructor(
    tokenName: string,
    phase: "onActivation" | "onDeactivation",
    reason: "unbound" | "no-deactivatable-binding" = "unbound",
  ) {
    super(
      reason === "unbound"
        ? `${phase}() is registered for '${tokenName}', which nothing is bound to in this container or its ancestors, so the hook can never run. Bind the token, or — if '${tokenName}' is a class you bound as an implementation via .to(${tokenName}) — register the hook against the token you bound instead.`
        : `${phase}() is registered for '${tokenName}', whose every binding in this container and its ancestors is transient, so the hook can never run: a transient instance is never deactivated. Make one of its bindings a singleton or scoped, or drop the hook.`,
    );
    this.tokenName = tokenName;
    this.phase = phase;
    this.reason = reason;
  }
}

/**
 * A {@link MetadataReader} described a class with something the container cannot use.
 *
 * @remarks Separate from {@link MissingMetadataError}: absent metadata is a class the container was
 * never told about, while invalid metadata is a reader that answered wrongly. Covers both the
 * constructor answer and the lifecycle one, since only the `reason` differs.
 *
 * @since 0.6.0
 */
export class InvalidMetadataError extends DiError {
  override readonly name = "InvalidMetadataError";
  readonly code = "INVALID_METADATA";
  readonly targetName: string;
  readonly reason: string;

  constructor(targetName: string, reason: string) {
    super(
      `MetadataReader returned invalid metadata for class '${targetName}': ${reason}. Check the reader bound to MetadataReaderToken or passed to Container.create().`,
    );
    this.targetName = targetName;
    this.reason = reason;
  }
}

/**
 * A class the container must construct but that carries no `@injectable()` metadata.
 *
 * @since 0.3.16-canary.0
 */
export class MissingMetadataError extends DiError {
  override readonly name = "MissingMetadataError";
  readonly code = "MISSING_METADATA";
  readonly targetName: string;

  constructor(targetName: string, inheritedFrom?: { readonly baseName: string; readonly dependencyCount: number }) {
    super(
      inheritedFrom === undefined
        ? `Class '${targetName}' is missing @injectable() decorator. Add @injectable([...deps]) or use toDynamic()/toResolved() instead.`
        : `Class '${targetName}' inherits ${String(inheritedFrom.dependencyCount)} declared constructor ${inheritedFrom.dependencyCount === 1 ? "dependency" : "dependencies"} from '${inheritedFrom.baseName}' but declares none of its own. Add @injectable([...deps]) to '${targetName}' — @injectable([]) if it takes none — or bind it with toDynamic()/toResolved().`,
    );
    this.targetName = targetName;
  }
}

/**
 * A sync `load()` given a module that needs async setup.
 *
 * @since 0.3.16-canary.0
 */
export class AsyncModuleLoadError extends DiError {
  override readonly name = "AsyncModuleLoadError";
  readonly code = "ASYNC_MODULE_LOAD";
  readonly moduleName: string;

  constructor(moduleName: string) {
    super(`Module '${moduleName}' is async. Use container.loadAsync() instead.`);
    this.moduleName = moduleName;
  }
}

/**
 * A `scoped` binding resolved in the root container, for a caller there or for a singleton that the root owns.
 *
 * @since 0.3.16-canary.0
 */
export class MissingScopeContextError extends DiError {
  override readonly name = "MissingScopeContextError";
  readonly code = "MISSING_SCOPE_CONTEXT";
  readonly tokenName: string;

  constructor(tokenName: string) {
    super(
      `Token '${tokenName}' is scoped, and was asked for from the root container or by a singleton that the root owns. Resolve it from a child opened with container.createChild(), or make that singleton scoped.`,
    );
    this.tokenName = tokenName;
  }
}

/**
 * An `@inject` accessor initialized with no container context open.
 *
 * @remarks Carries the class and the accessor separately: a nameless class is possible (an anonymous
 * class expression has an empty `name`), and a message that claims a class it does not have is what
 * sent readers looking for a class called `clock`.
 *
 * @since 0.3.16-canary.0
 */
export class MissingContainerContextError extends DiError {
  override readonly name = "MissingContainerContextError";
  readonly code = "MISSING_CONTAINER_CONTEXT";
  /** The class being constructed, or `undefined` when it has no readable name. */
  readonly className: string | undefined;
  readonly accessorName: string | symbol;

  constructor(className: string | undefined, accessorName: string | symbol) {
    const accessor = `@inject accessor '${String(accessorName)}'`;
    super(
      className === undefined
        ? `An ${accessor} was initialized outside a container context. Resolve its class through a container, or open a synchronous context with runWithContainer() (the context does not survive an await).`
        : `Class '${className}' has an ${accessor} but was constructed outside a container context. Resolve it via container.resolve(${className}), or open a synchronous context with runWithContainer() (the context does not survive an await).`,
    );
    this.className = className;
    this.accessorName = accessorName;
  }
}

/**
 * A slot step or a second `to*()` on a chain that already registered its binding.
 *
 * @remarks A chain is its binding and registers exactly once, in its final shape, so its slot is
 * settled by `to*()`; a token bound twice is two `bind()` calls, the second of which displaces the
 * first under slot last-wins.
 *
 * @since 0.10.0
 */
export class ChainAlreadyRegisteredError extends DiError {
  override readonly name = "ChainAlreadyRegisteredError";
  readonly code = "CHAIN_ALREADY_REGISTERED";
  readonly tokenName: string;

  constructor(tokenName: string) {
    super(
      `The binding for token '${tokenName}' is already registered on this chain, so its slot is final. Declare when*() and many() before to*(), or call bind() again to register another binding for the token.`,
    );
    this.tokenName = tokenName;
  }
}

/**
 * `many()` on a binding with a named or tagged slot, or a slot constraint on a collection member.
 *
 * @remarks A collection member keeps the default slot: its membership replaces slot last-wins, and a
 * tagged member would have no index able to return every member of the tag.
 *
 * @since 0.10.0
 */
export class ManyBindingSlotError extends DiError {
  override readonly name = "ManyBindingSlotError";
  readonly code = "MANY_BINDING_SLOT";
  readonly tokenName: string;

  constructor(tokenName: string) {
    super(
      `A many() binding for token '${tokenName}' keeps the default slot: it cannot also declare whenNamed() or whenTagged().`,
    );
    this.tokenName = tokenName;
  }
}

/**
 * A scope, a lifecycle hook or `id()` asked of a fluent chain before a `to*()` call registered its binding.
 *
 * @remarks The builder types make this unreachable from TypeScript — `bind()` returns
 * `BindToBuilder`, which exposes only the slot steps and `to*()`. It exists for JavaScript callers and
 * for anyone who casts past the types, so the misuse fails loudly instead of mutating nothing.
 *
 * @since 0.10.0
 */
export class ChainNotRegisteredError extends DiError {
  override readonly name = "ChainNotRegisteredError";
  readonly code = "CHAIN_NOT_REGISTERED";
  readonly tokenName: string;

  constructor(tokenName: string) {
    super(
      `Cannot refine the binding for token '${tokenName}' before choosing a target. Call a to*() method first — for example .to(SomeClass), .toConstantValue(value) or .toDynamic(factory).`,
    );
    this.tokenName = tokenName;
  }
}

/**
 * A `rebind()` of a token that has no own binding in this container.
 *
 * @since 0.3.16-canary.0
 */
export class RebindUnboundTokenError extends DiError {
  override readonly name = "RebindUnboundTokenError";
  readonly code = "REBIND_UNBOUND_TOKEN";
  readonly tokenName: string;

  constructor(tokenName: string) {
    super(
      `Cannot rebind token '${tokenName}' because it has no own binding in this container. Use container.bind(${tokenName}) to create a new binding instead.`,
    );
    this.tokenName = tokenName;
  }
}

/**
 * `toSelf()` on a token that is not a class, so there is nothing to construct.
 *
 * @since 0.5.0-canary.9
 */
export class SelfBindingRequiresClassError extends DiError {
  override readonly name = "SelfBindingRequiresClassError";
  readonly code = "SELF_BINDING_REQUIRES_CLASS";
  readonly tokenName: string;

  constructor(tokenName: string) {
    super(
      `toSelf() needs the token to be the class it constructs, and '${tokenName}' is not a class. Use .to(SomeClass) to name the implementation, or bind the class itself with container.bind(SomeClass).toSelf().`,
    );
    this.tokenName = tokenName;
  }
}

/**
 * A decorator that acts on one instance was applied to a static member.
 *
 * @remarks Instance-only by construction: `@inject` resolves through the container active while an
 * instance is built, and `@postConstruct`/`@preDestroy` bracket one instance's lifecycle. A static
 * member belongs to the class, which no container constructs.
 *
 * @since 0.6.0
 */
export class StaticMemberDecoratorError extends DiError {
  override readonly name = "StaticMemberDecoratorError";
  readonly code = "STATIC_MEMBER_DECORATOR";
  readonly decoratorName: string;
  readonly memberName: string;

  constructor(decoratorName: string, memberName: string) {
    super(
      `@${decoratorName}() applies to instance members only, and '${memberName}' is static. Move it to an instance member, or read the value from the container where the static member is used.`,
    );
    this.decoratorName = decoratorName;
    this.memberName = memberName;
  }
}

/**
 * A `@postConstruct` or `@preDestroy` on a method whose key is a symbol, which the lifecycle reader cannot name.
 *
 * @remarks Reported at decoration rather than at resolve, so the error points at the declaration
 * instead of a `MetadataReader` the caller never configured.
 *
 * @since 0.11.0
 */
export class SymbolKeyedLifecycleError extends DiError {
  override readonly name = "SymbolKeyedLifecycleError";
  readonly code = "SYMBOL_KEYED_LIFECYCLE";
  readonly decoratorName: string;
  readonly memberName: string;

  constructor(decoratorName: string, memberName: string) {
    super(
      `@${decoratorName}() does not support a symbol-keyed method ('${memberName}'). Give the lifecycle method a string name.`,
    );
    this.decoratorName = decoratorName;
    this.memberName = memberName;
  }
}

/**
 * A `@postConstruct` or `@preDestroy` on a private method, which the lifecycle reader cannot call by name.
 *
 * @remarks Reported at decoration rather than at resolve, so the error points at the declaration
 * instead of a `MetadataReader` the caller never configured.
 *
 * @since 0.13.0
 */
export class PrivateLifecycleMethodError extends DiError {
  override readonly name = "PrivateLifecycleMethodError";
  readonly code = "PRIVATE_LIFECYCLE_METHOD";
  readonly decoratorName: string;
  readonly memberName: string;

  constructor(decoratorName: string, memberName: string) {
    super(
      `@${decoratorName}() does not support a private method ('${memberName}'). Make the lifecycle method public, and call the private code from it.`,
    );
    this.decoratorName = decoratorName;
    this.memberName = memberName;
  }
}

/**
 * A decorator handed no metadata object, because the runtime has no `Symbol.metadata` to key one by.
 *
 * @remarks TypeScript compiles `context.metadata` to `undefined` when `Symbol.metadata` is missing, so
 * the fix is installing it before any decorated class is defined — the key this library reads.
 *
 * @since 0.11.0
 */
export class MissingDecoratorMetadataError extends DiError {
  override readonly name = "MissingDecoratorMetadataError";
  readonly code = "MISSING_DECORATOR_METADATA";
  readonly decoratorName: string;

  constructor(decoratorName: string) {
    super(
      `@${decoratorName}() received no decorator metadata: this runtime has no Symbol.metadata. Install it before any decorated class is defined, e.g. in a module imported first: (Symbol as { metadata?: symbol }).metadata ??= Symbol.for("Symbol.metadata");`,
    );
    this.decoratorName = decoratorName;
  }
}

/**
 * A `binding()` definition no chain could spell: no strategy, several, or a key its strategy does not allow.
 *
 * @remarks Raised where the declaration is written, for callers the compiler cannot reach, so a
 * declared module that was built can always be loaded.
 *
 * @since 0.11.0
 */
export class InvalidBindingDeclarationError extends DiError {
  override readonly name = "InvalidBindingDeclarationError";
  readonly code = "INVALID_BINDING_DECLARATION";
  readonly tokenName: string;
  readonly reason: string;

  constructor(tokenName: string, reason: string) {
    super(`Invalid binding declaration for '${tokenName}': ${reason}.`);
    this.tokenName = tokenName;
    this.reason = reason;
  }
}

/**
 * An operation attempted on a container that has already been disposed.
 *
 * @since 0.3.16-canary.0
 */
export class DisposedContainerError extends DiError {
  override readonly name = "DisposedContainerError";
  readonly code = "DISPOSED_CONTAINER";

  constructor() {
    super("Cannot perform operations on a disposed container.");
  }
}

/**
 * A `@postConstruct` or `onActivation` hook that returned a `Promise` on a sync resolution path.
 *
 * @since 0.3.16-canary.0
 */
export class AsyncActivationError extends DiError {
  override readonly name = "AsyncActivationError";
  readonly code = "ASYNC_ACTIVATION";
  readonly tokenName: string;
  readonly hookKind: "postConstruct" | "onActivation";
  readonly methodName: string | undefined;

  constructor(tokenName: string, hookKind: "postConstruct" | "onActivation", methodName?: string) {
    const detail =
      hookKind === "postConstruct"
        ? `@postConstruct method '${methodName ?? ""}' of '${tokenName}' returned a Promise`
        : `onActivation for '${tokenName}' returned a Promise`;
    super(`${detail}. Use resolveAsync() instead.`);
    this.tokenName = tokenName;
    this.hookKind = hookKind;
    this.methodName = methodName;
  }
}
