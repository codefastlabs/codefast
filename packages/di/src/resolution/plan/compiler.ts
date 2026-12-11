/**
 * Compiles a transient class or resolved-factory binding into a nested-constructor closure.
 *
 * @remarks A dependency the compiler cannot inline escapes to a resolver callback instead; the
 * closure must stay callable for it, which is what bounds what may be inlined.
 */
import type { AmbientResolution } from "#ambient-container";
import { isPreparableSlot, PreparedAccessorResolution } from "#ambient-container";
import type { Binding } from "#core/binding";
import { NO_INSTANCE } from "#core/binding";
import type { ConstructorInvocation } from "#core/constructor-type";
import type { Token } from "#core/token";
import { tokenName } from "#core/token";
import type { Constructor, ResolutionFrame, ResolveOptions } from "#core/types";
import { AsyncResolutionError, CircularDependencyError } from "#errors";
import type { DependencySlot } from "#injection/dependency-slot";
import { injectionSlotToResolveOptions } from "#injection/dependency-slot";
import type { ConstructorMetadata } from "#metadata/types";
import { settleInOrder } from "#resolution/async-fan-out";
import { cycleNamesOf, enterSeededPath, leaveSeededPath } from "#resolution/path";
import type { AsyncPlanNode, PlanNode } from "#resolution/plan/codegen";
import {
  generateAsyncPlan,
  generatePlan,
  isPlanCodegenAvailable,
  PLAN_CODEGEN_THRESHOLD,
} from "#resolution/plan/codegen";

/**
 * Compilation asked to retry later (class lifecycle metadata not discovered yet).
 *
 * @since 0.5.0-canary.7
 */
export const PLAN_RETRY: unique symbol = Symbol("di:plan-retry");

/**
 * A compiled plan, `null` for "not plannable under the current cache versions",
 * or {@link PLAN_RETRY} when a first runtime resolve must discover metadata first.
 *
 * @since 0.5.0-canary.7
 */
export type InstantiationPlanCompileResult = (() => unknown) | null | typeof PLAN_RETRY;

/** One compiled sync node: the closure that runs it and the shape the code generator renders. */
interface SyncNode {
  readonly run: () => unknown;
  readonly node: PlanNode;
}

/**
 * What compiling one *dependency* can yield.
 *
 * @remarks No `null`: a dependency escapes rather than failing, so "no plan" is only ever a
 * verdict on a plan's root.
 */
type DependencyCompileResult = SyncNode | typeof PLAN_RETRY;

type SyncPlanCompileResult = SyncNode | null | typeof PLAN_RETRY;

/**
 * Whether a compiled async thunk's return needs awaiting: never, at runtime's discretion, or always.
 *
 * @remarks Settled at compile time so a fully synchronous subtree touches no promise, while anything
 * that may yield one routes through `Promise.all` — the interpreted async path awaits every dependency.
 */
type ThunkPromiseShape = "never" | "maybe" | "always";

/** One compiled async dependency: its thunk, what its return needs from the consumer, and its shape for the generator. */
interface AsyncNodeThunk {
  readonly run: () => unknown;
  readonly promiseShape: ThunkPromiseShape;
  readonly node: AsyncPlanNode;
}

type AsyncDependencyCompileResult = AsyncNodeThunk | typeof PLAN_RETRY;

function allSynchronous(deps: ReadonlyArray<AsyncNodeThunk>): boolean {
  for (let index = 0; index < deps.length; index += 1) {
    if (deps[index]!.promiseShape !== "never") {
      return false;
    }
  }
  return true;
}

/**
 * The promise-aware combinator: run every dep thunk, settle them together, then apply.
 *
 * @remarks A dep's sync throw becomes that slot's rejection so its siblings still start — the
 * interpreted path starts every sibling before any failure is reported, and so does this; a failure
 * is the first in declaration order, as it is on every other lane.
 */
function settleThenApply(
  deps: ReadonlyArray<AsyncNodeThunk>,
  apply: (values: Array<unknown>) => unknown,
): () => Promise<unknown> {
  if (deps.length === 1) {
    // One dependency has one outcome, so there is nothing to order and no fan-out to settle.
    const only = deps[0]!.run;
    const applyOne = (value: unknown): unknown => apply([value]);
    return () => {
      let pending: unknown;
      try {
        pending = only();
      } catch (dependencyError) {
        pending = Promise.reject(dependencyError);
      }
      return Promise.resolve(pending).then(applyOne);
    };
  }
  return () => {
    const pending = new Array<unknown>(deps.length);
    for (let index = 0; index < deps.length; index += 1) {
      try {
        pending[index] = deps[index]!.run();
      } catch (dependencyError) {
        pending[index] = Promise.reject(dependencyError);
      }
    }
    return settleInOrder(pending, apply);
  };
}

/**
 * A dependency's terminal binding — all a compiled thunk needs.
 *
 * @since 0.5.0-canary.7
 */
export interface InstantiationPlanDependencyEntry {
  readonly binding: Binding;
}

/**
 * Everything the compiler needs from its resolver, expressed as behavior so the
 * compiler stays independently testable and free of resolver internals.
 *
 * @since 0.5.0-canary.7
 */
export interface InstantiationPlanHost {
  /** Owner-aware: container-level hooks belong to the binding's owner, which may be a parent. */
  hasActivationHandlers(binding: Binding): boolean;
  /** Cached postConstruct presence — `undefined` until a runtime resolve discovers it. */
  knownPostConstruct(target: Constructor): boolean | undefined;
  /** The slots of a class's `@inject` accessors, in the order their initializers run; empty when it has none. */
  accessorSlots(target: Constructor): ReadonlyArray<DependencySlot>;
  /** Constructs a class with the container ambient and `resolution` answering its accessors. */
  constructWithAccessors(target: ConstructorInvocation, deps: Array<unknown>, resolution: AmbientResolution): unknown;
  getConstructorMetadata(target: Constructor): ConstructorMetadata | undefined;
  /** Options-less lookup with alias hops folded; `null` when the fast lane can't answer. */
  lookupDependencyEntry(token: Token<unknown> | Constructor): InstantiationPlanDependencyEntry | null;
  /**
   * A single-criterion lookup a plan may bake in, or `null` when the answer is not the compiler's
   * to make.
   *
   * @remarks Selection for such a request is an index hit *and* a predicate, and a predicate reads
   * the resolution path — so only a candidate carrying none of one can be decided ahead of time.
   */
  lookupPathIndependentEntry(
    token: Token<unknown> | Constructor,
    options: ResolveOptions,
  ): InstantiationPlanDependencyEntry | null;
  /** The frame the interpreted path pushes for this binding, so escapes can replay it. */
  getResolutionFrame(binding: Binding): ResolutionFrame;
  /** Swaps a plan the host still holds for its successor; a plan the host has since dropped stays dropped. */
  replacePlan(binding: Binding, current: () => unknown, next: () => unknown): void;
  /** The async counterpart of {@link InstantiationPlanHost.replacePlan}, over the async plan map. */
  replaceAsyncPlan(binding: Binding, current: () => unknown, next: () => unknown): void;
  /** Runtime resolve for an escaped dependency, seeded with the ancestor frames above it. */
  resolveEscaped(
    token: Token<unknown> | Constructor,
    options: ResolveOptions | undefined,
    arity: EscapeArity,
    resolutionStack: Array<ResolutionFrame>,
  ): unknown;
  /** The async counterpart of {@link InstantiationPlanHost.resolveEscaped}, replaying the async dispatch. */
  resolveEscapedAsync(
    token: Token<unknown> | Constructor,
    options: ResolveOptions | undefined,
    arity: EscapeArity,
    resolutionStack: Array<ResolutionFrame>,
  ): Promise<unknown>;
}

/**
 * Which resolve an escaped dependency replays — mirrors how the interpreted path dispatches
 * a constructor param.
 *
 * @since 0.5.0-canary.8
 */
export type EscapeArity = "all" | "optional" | "single";

/**
 * The compiler that flattens a class or resolved binding's dependencies into an instantiation plan.
 *
 * @since 0.3.16-canary.1
 */
export class InstantiationPlanCompiler {
  readonly #host: InstantiationPlanHost;
  #generatedPlanCount = 0;

  constructor(host: InstantiationPlanHost) {
    this.#host = host;
  }

  /** Plans this compiler has generated as functions of their own. */
  get generatedPlanCount(): number {
    return this.#generatedPlanCount;
  }

  compile(binding: Binding & { kind: "class" | "resolved" }): InstantiationPlanCompileResult {
    const compiled =
      binding.kind === "class"
        ? this.#compileClassPlan(binding, new Set(), 0, [])
        : this.#compileResolvedPlan(binding, new Set(), 0, []);
    if (compiled === null || compiled === PLAN_RETRY) {
      return compiled;
    }
    const host = this.#host;
    return this.#tieredRoot(
      binding,
      compiled.run,
      (reportCycle) => generatePlan(compiled.node, binding, reportCycle),
      (current, next) => host.replacePlan(binding, current, next),
    );
  }

  /**
   * Tiers a root plan with its binding held in flight for the plan's synchronous run, in both tiers.
   *
   * @remarks A plan pushes no frame, so a constructor that resolves back through the container would take the plan
   * lane again; the flag reports that re-entry as the cycle it is, as the interpreted lanes do.
   */
  #tieredRoot(
    binding: Binding,
    closure: () => unknown,
    generate: (reportCycle: () => never) => (() => unknown) | null,
    replace: (current: () => unknown, next: () => unknown) => void,
  ): () => unknown {
    const reportCycle = (): never => {
      throw new CircularDependencyError(cycleNamesOf([], tokenName(binding.token)));
    };
    const guarded = (): unknown => {
      if (binding.inFlight) {
        reportCycle();
      }
      binding.inFlight = true;
      try {
        return closure();
      } finally {
        binding.inFlight = false;
      }
    };
    return this.#tiered(guarded, () => generate(reportCycle), replace);
  }

  /**
   * The closure runs first; a plan that keeps running is generated as a function of its own and
   * takes the closure's place in the host's map, so nothing resolved a few times ever compiles one.
   */
  #tiered(
    closure: () => unknown,
    generate: () => (() => unknown) | null,
    replace: (current: () => unknown, next: () => unknown) => void,
  ): () => unknown {
    if (!isPlanCodegenAvailable()) {
      return closure;
    }
    let runs = 0;
    const plan = (): unknown => {
      runs += 1;
      if (runs === PLAN_CODEGEN_THRESHOLD) {
        const generated = generate();
        if (generated !== null) {
          this.#generatedPlanCount += 1;
        }
        replace(plan, generated ?? closure);
      }
      return closure();
    };
    return plan;
  }

  /**
   * Re-entry into the runtime resolver for a dependency the plan can't see through.
   *
   * The ancestors are fixed at compile time, so the seed is built once and lent per call — the
   * root-stack rule one level down: every sync lane pops what it pushes, so the owned array still
   * holds exactly the seed when a call returns. A reentrant call finds it claimed and mints its
   * own copy; a return that did not restore the length hands nothing back, so the next call mints.
   * The plan pushed no frame for the ancestors it inlined, so the seed's bindings are marked in
   * flight around the call: an escaped factory cycling back into one is caught as the interpreted
   * path would catch it.
   */
  #compileEscapeThunk(
    token: Token<unknown> | Constructor,
    ancestors: ReadonlyArray<Binding>,
    arity: EscapeArity = "single",
    options?: ResolveOptions,
  ): SyncNode {
    const host = this.#host;
    const frames = ancestors.map((ancestor) => host.getResolutionFrame(ancestor));
    const depth = frames.length;
    let owned: Array<ResolutionFrame> | undefined = [...frames];
    // A plan root's own opaque dependency has one ancestor, and it is the common escape, so its
    // marking is written out: one flag read and at most two writes, no loop and no call.
    const only = ancestors.length === 1 ? ancestors[0] : undefined;
    const run =
      only === undefined
        ? (): unknown => {
            const stack = owned ?? [...frames];
            owned = undefined;
            const alreadyInFlight = enterSeededPath(ancestors);
            try {
              return host.resolveEscaped(token, options, arity, stack);
            } finally {
              leaveSeededPath(ancestors, alreadyInFlight);
              if (stack.length === depth) {
                owned = stack;
              }
            }
          }
        : (): unknown => {
            const stack = owned ?? [...frames];
            owned = undefined;
            const wasInFlight = only.inFlight;
            if (!wasInFlight) {
              only.inFlight = true;
            }
            try {
              return host.resolveEscaped(token, options, arity, stack);
            } finally {
              if (!wasInFlight) {
                only.inFlight = false;
              }
              if (stack.length === depth) {
                owned = stack;
              }
            }
          };
    return { run, node: { kind: "thunk", run } };
  }

  // A resolved binding declares its deps as explicit descriptors — same rules as
  // class params, with the factory call (and its sync-only check) in place of `new`.
  #compileResolvedPlan(
    binding: Binding & { kind: "resolved" },
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
  ): SyncPlanCompileResult {
    if (binding.activationHook !== undefined || this.#host.hasActivationHandlers(binding)) {
      return null;
    }
    const factory = binding.factory;
    const tokenDisplayName = tokenName(binding.token);
    // The caller asked for the root; an inlined factory below it is only the async source.
    const rootDisplayName = ancestors.length === 0 ? tokenDisplayName : tokenName(ancestors[0]!.token);
    const deps = new Array<SyncNode>(binding.deps.length);
    const depAncestors = [...ancestors, binding];
    compileStack.add(binding.identifier);
    try {
      for (let index = 0; index < binding.deps.length; index += 1) {
        const dep = this.#compileInjectionThunk(binding.deps[index]!, compileStack, depth, depAncestors);
        if (dep === PLAN_RETRY) {
          return dep;
        }
        deps[index] = dep;
      }
    } finally {
      compileStack.delete(binding.identifier);
    }
    const runs = deps.map((dep) => dep.run);
    const settle = (factoryResult: unknown): unknown => {
      if (factoryResult instanceof Promise) {
        throw new AsyncResolutionError(rootDisplayName, tokenDisplayName);
      }
      return factoryResult;
    };
    return {
      run: () => settle(factory(...runs.map((run) => run()))),
      node: { kind: "call", factory, settle, deps: deps.map((dep) => dep.node) },
    };
  }

  /**
   * One dependency of a plan node — a constructor param or a `toResolved` descriptor.
   *
   * @remarks Anything but a plain required single dependency escapes to the runtime path.
   */
  #compileInjectionThunk(
    descriptor: DependencySlot,
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
  ): DependencyCompileResult {
    const token = descriptor.token;
    const options = injectionSlotToResolveOptions(descriptor);
    if (descriptor.multi) {
      return this.#compileEscapeThunk(token, ancestors, "all", options);
    }
    if (descriptor.optional) {
      return this.#compileEscapeThunk(token, ancestors, "optional", options);
    }
    if (options !== undefined) {
      // A criterion the registry can settle without reading a path is a dependency like any other:
      // it escapes only because the host cannot decide it ahead of time.
      const indexed = this.#host.lookupPathIndependentEntry(token, options);
      if (indexed !== null) {
        return this.#compileDepThunk(indexed, compileStack, depth, ancestors, options);
      }
      return this.#compileEscapeThunk(token, ancestors, "single", options);
    }
    const entry = this.#host.lookupDependencyEntry(token);
    if (entry === null) {
      return this.#compileEscapeThunk(token, ancestors);
    }
    return this.#compileDepThunk(entry, compileStack, depth, ancestors);
  }

  #compileClassPlan(
    binding: Binding & { kind: "class" },
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
  ): SyncPlanCompileResult {
    if (binding.activationHook !== undefined || this.#host.hasActivationHandlers(binding)) {
      return null;
    }
    const target = binding.target;
    const hasPostConstruct = this.#host.knownPostConstruct(target);
    if (hasPostConstruct === undefined) {
      return PLAN_RETRY;
    }
    if (hasPostConstruct) {
      return null;
    }
    const accessorSlots = this.#preparableAccessorSlots(target);
    if (accessorSlots === null) {
      return null;
    }
    const invokable = target as ConstructorInvocation;
    const meta = this.#host.getConstructorMetadata(target);
    // Metadata-less classes with required params throw on the runtime path — keep them there.
    if (meta === undefined && target.length !== 0) {
      return null;
    }
    const params = meta?.params ?? [];
    if (params.length === 0 && accessorSlots.length === 0) {
      return this.#classNode(invokable, []);
    }
    const deps = new Array<SyncNode>(params.length);
    const accessorDeps = new Array<SyncNode>(accessorSlots.length);
    const depAncestors = [...ancestors, binding];
    compileStack.add(binding.identifier);
    try {
      for (let index = 0; index < params.length; index += 1) {
        const dep = this.#compileInjectionThunk(params[index]!, compileStack, depth, depAncestors);
        if (dep === PLAN_RETRY) {
          return dep;
        }
        deps[index] = dep;
      }
      for (let index = 0; index < accessorSlots.length; index += 1) {
        const dep = this.#compileInjectionThunk(accessorSlots[index]!, compileStack, depth, depAncestors);
        if (dep === PLAN_RETRY) {
          return dep;
        }
        accessorDeps[index] = dep;
      }
    } finally {
      compileStack.delete(binding.identifier);
    }
    if (accessorSlots.length === 0) {
      return this.#classNode(invokable, deps);
    }
    return this.#accessorClassNode(invokable, deps, accessorSlots, accessorDeps, depAncestors);
  }

  /**
   * A class whose accessors take values the plan resolves before `new`, as its params do.
   *
   * @remarks The fallback resolves an accessor the prepared values do not cover, seeded with the class
   * on the path so a cycle back into it is still caught.
   */
  #accessorClassNode(
    invokable: ConstructorInvocation,
    deps: ReadonlyArray<SyncNode>,
    accessorSlots: ReadonlyArray<DependencySlot>,
    accessorDeps: ReadonlyArray<SyncNode>,
    ancestors: ReadonlyArray<Binding>,
  ): SyncNode {
    const host = this.#host;
    const fallback = this.#seededResolution(ancestors);
    const construct = (params: Array<unknown>, accessorValues: Array<unknown>): unknown =>
      host.constructWithAccessors(
        invokable,
        params,
        new PreparedAccessorResolution(fallback, accessorSlots, accessorValues),
      );
    const runs = deps.map((dep) => dep.run);
    const accessorRuns = accessorDeps.map((dep) => dep.run);
    const node: PlanNode = {
      kind: "accessors",
      construct,
      deps: deps.map((dep) => dep.node),
      accessors: accessorDeps.map((dep) => dep.node),
    };
    // The common shape — no constructor params, one accessor — is written out so it maps nothing.
    if (runs.length === 0 && accessorRuns.length === 1) {
      const accessor0 = accessorRuns[0]!;
      return { run: () => construct([], [accessor0()]), node };
    }
    return {
      run: () =>
        construct(
          runs.map((run) => run()),
          accessorRuns.map((run) => run()),
        ),
      node,
    };
  }

  /** A class's accessor slots, or `null` when one is a record no `@inject` initializer will ask for. */
  #preparableAccessorSlots(target: Constructor): ReadonlyArray<DependencySlot> | null {
    const accessorSlots = this.#host.accessorSlots(target);
    // A custom reader's own record would be resolved for nothing, so its class stays on the interpreted lane.
    for (let index = 0; index < accessorSlots.length; index += 1) {
      if (!isPreparableSlot(accessorSlots[index]!)) {
        return null;
      }
    }
    return accessorSlots;
  }

  /**
   * Constructs an accessor class from its settled params, resolving its accessors synchronously first.
   *
   * @remarks The async lane's construction, where the params may have been awaited but the accessors
   * resolve on the sync lane, as their initializers would.
   */
  #accessorConstruct(
    invokable: ConstructorInvocation,
    accessorSlots: ReadonlyArray<DependencySlot>,
    accessorDeps: ReadonlyArray<SyncNode>,
    ancestors: ReadonlyArray<Binding>,
  ): (params: Array<unknown>) => unknown {
    const host = this.#host;
    const fallback = this.#seededResolution(ancestors);
    const accessorRuns = accessorDeps.map((dep) => dep.run);
    if (accessorRuns.length === 1) {
      const accessor0 = accessorRuns[0]!;
      return (params) =>
        host.constructWithAccessors(
          invokable,
          params,
          new PreparedAccessorResolution(fallback, accessorSlots, [accessor0()]),
        );
    }
    return (params) =>
      host.constructWithAccessors(
        invokable,
        params,
        new PreparedAccessorResolution(
          fallback,
          accessorSlots,
          accessorRuns.map((run) => run()),
        ),
      );
  }

  /** A path-continuing resolution seeded with fixed ancestors, for a request no thunk was compiled for. */
  #seededResolution(ancestors: ReadonlyArray<Binding>): AmbientResolution {
    const host = this.#host;
    const frames = ancestors.map((ancestor) => host.getResolutionFrame(ancestor));
    const escaped = (token: Token<unknown> | Constructor, options: ResolveOptions | undefined, arity: EscapeArity) => {
      const alreadyInFlight = enterSeededPath(ancestors);
      try {
        return host.resolveEscaped(token, options, arity, [...frames]);
      } finally {
        leaveSeededPath(ancestors, alreadyInFlight);
      }
    };
    return {
      resolve: <Value>(token: Token<Value> | Constructor<Value>, options?: ResolveOptions): Value =>
        escaped(token, options, "single") as Value,
      resolveOptional: <Value>(token: Token<Value> | Constructor<Value>, options?: ResolveOptions): Value | undefined =>
        escaped(token, options, "optional") as Value | undefined,
    };
  }

  // The closure is hand-written per arity up to three so the common shapes spread nothing.
  #classNode(invokable: ConstructorInvocation, deps: ReadonlyArray<SyncNode>): SyncNode {
    const nodes = deps.map((dep) => dep.node);
    const node: PlanNode = { kind: "construct", target: invokable, deps: nodes };
    switch (deps.length) {
      case 0:
        return { run: () => new invokable(), node };
      case 1: {
        const dep0 = deps[0]!.run;
        return { run: () => new invokable(dep0()), node };
      }
      case 2: {
        const dep0 = deps[0]!.run;
        const dep1 = deps[1]!.run;
        return { run: () => new invokable(dep0(), dep1()), node };
      }
      case 3: {
        const dep0 = deps[0]!.run;
        const dep1 = deps[1]!.run;
        const dep2 = deps[2]!.run;
        return { run: () => new invokable(dep0(), dep1(), dep2()), node };
      }
      default: {
        const runs = deps.map((dep) => dep.run);
        return { run: () => new invokable(...runs.map((run) => run())), node };
      }
    }
  }

  #compileDepThunk(
    entry: InstantiationPlanDependencyEntry,
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
    options?: ResolveOptions,
  ): DependencyCompileResult {
    const { binding } = entry;
    if (binding.kind === "constant" && binding.activationHook === undefined) {
      if (!this.#host.hasActivationHandlers(binding)) {
        const value = binding.value;
        return { run: () => value, node: { kind: "value", value } };
      }
    }
    const scope = binding.scope;
    if (scope === "singleton") {
      // Cached-singleton read; the first materialization escapes so it sees the same ancestors
      // (and therefore the same cycle detection) the interpreted path would have built.
      const escape = this.#compileEscapeThunk(binding.token, ancestors, "single", options).run;
      const singletonBinding = binding;
      return {
        run: () => {
          const cached = singletonBinding.instance;
          return cached === NO_INSTANCE ? escape() : cached;
        },
        node: { kind: "singleton", binding: singletonBinding, escape },
      };
    }
    if (scope === "transient" && !compileStack.has(binding.identifier)) {
      let inlined: SyncPlanCompileResult = null;
      if (binding.kind === "class") {
        inlined = this.#compileClassPlan(binding, compileStack, depth + 1, ancestors);
      } else if (binding.kind === "resolved") {
        inlined = this.#compileResolvedPlan(binding, compileStack, depth + 1, ancestors);
      }
      if (inlined !== null) {
        return inlined;
      }
    }
    // Anything opaque — a dynamic factory, a scoped binding, an activation hook, a node the compiler
    // declined — runs on the runtime path, seeded with this plan's ancestors.
    return this.#compileEscapeThunk(binding.token, ancestors, "single", options);
  }

  // ── The async lane ─────────────────────────────────────────────────────────────────────────────────────────────────

  /**
   * Compiles a transient binding whose graph is statically visible, for the async entry point.
   *
   * @remarks Same gates as the sync lane; the differences are downstream — escapes replay the async
   * dispatch, and a node whose dependencies may yield promises awaits them together, exactly as the
   * interpreted async path does.
   */
  compileAsync(binding: Binding & { kind: "class" | "resolved" | "resolved-async" }): InstantiationPlanCompileResult {
    const node =
      binding.kind === "class"
        ? this.#compileAsyncClassNode(binding, new Set(), 0, [])
        : this.#compileAsyncResolvedNode(binding, new Set(), 0, []);
    if (node === null || node === PLAN_RETRY) {
      return node;
    }
    const host = this.#host;
    return this.#tieredRoot(
      binding,
      node.run,
      (reportCycle) => generateAsyncPlan(node.node, binding, reportCycle),
      (current, next) => host.replaceAsyncPlan(binding, current, next),
    );
  }

  #compileAsyncEscapeThunk(
    token: Token<unknown> | Constructor,
    ancestors: ReadonlyArray<Binding>,
    arity: EscapeArity = "single",
    options?: ResolveOptions,
  ): AsyncNodeThunk {
    const host = this.#host;
    const frames = ancestors.map((ancestor) => host.getResolutionFrame(ancestor));
    const run = (): unknown => host.resolveEscapedAsync(token, options, arity, [...frames]);
    return { run, promiseShape: "always", node: { kind: "thunk", run } };
  }

  #compileAsyncClassNode(
    binding: Binding & { kind: "class" },
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
  ): AsyncNodeThunk | null | typeof PLAN_RETRY {
    if (binding.activationHook !== undefined || this.#host.hasActivationHandlers(binding)) {
      return null;
    }
    const target = binding.target;
    const hasPostConstruct = this.#host.knownPostConstruct(target);
    if (hasPostConstruct === undefined) {
      return PLAN_RETRY;
    }
    if (hasPostConstruct) {
      return null;
    }
    const accessorSlots = this.#preparableAccessorSlots(target);
    if (accessorSlots === null) {
      return null;
    }
    const invokable = target as ConstructorInvocation;
    const meta = this.#host.getConstructorMetadata(target);
    if (accessorSlots.length > 0) {
      return this.#compileAsyncAccessorClassNode(
        binding,
        invokable,
        meta,
        accessorSlots,
        compileStack,
        depth,
        ancestors,
      );
    }
    const leaf: AsyncNodeThunk = {
      run: () => new invokable(),
      promiseShape: "never",
      node: { kind: "construct", target: invokable, deps: [], awaits: false },
    };
    if (meta === undefined) {
      // Metadata-less classes with required params throw on the runtime path — keep them there.
      return target.length === 0 ? leaf : null;
    }
    const params = meta.params;
    if (params.length === 0) {
      return leaf;
    }
    const depThunks = new Array<AsyncNodeThunk>(params.length);
    const depAncestors = [...ancestors, binding];
    compileStack.add(binding.identifier);
    try {
      for (let index = 0; index < params.length; index += 1) {
        const thunk = this.#compileAsyncInjectionThunk(params[index]!, compileStack, depth, depAncestors);
        if (thunk === PLAN_RETRY) {
          return thunk;
        }
        depThunks[index] = thunk;
      }
    } finally {
      compileStack.delete(binding.identifier);
    }
    const nodes = depThunks.map((thunk) => thunk.node);
    if (allSynchronous(depThunks)) {
      const node: AsyncPlanNode = { kind: "construct", target: invokable, deps: nodes, awaits: false };
      switch (depThunks.length) {
        case 1: {
          const dep0 = depThunks[0]!.run;
          return { run: () => new invokable(dep0()), promiseShape: "never", node };
        }
        case 2: {
          const dep0 = depThunks[0]!.run;
          const dep1 = depThunks[1]!.run;
          return { run: () => new invokable(dep0(), dep1()), promiseShape: "never", node };
        }
        default:
          return {
            run: () => new invokable(...depThunks.map((thunk) => thunk.run())),
            promiseShape: "never",
            node,
          };
      }
    }
    return {
      run: settleThenApply(depThunks, (values) => new invokable(...values)),
      promiseShape: "always",
      node: { kind: "construct", target: invokable, deps: nodes, awaits: true },
    };
  }

  /**
   * An accessor class on the async lane: its params settle as any class's do, then its accessors
   * resolve synchronously and the class constructs, the order the interpreted async lane keeps.
   */
  #compileAsyncAccessorClassNode(
    binding: Binding & { kind: "class" },
    invokable: ConstructorInvocation,
    meta: ConstructorMetadata | undefined,
    accessorSlots: ReadonlyArray<DependencySlot>,
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
  ): AsyncNodeThunk | null | typeof PLAN_RETRY {
    // Metadata-less classes with required params throw on the runtime path — keep them there.
    if (meta === undefined && binding.target.length !== 0) {
      return null;
    }
    const params = meta?.params ?? [];
    const depThunks = new Array<AsyncNodeThunk>(params.length);
    const accessorDeps = new Array<SyncNode>(accessorSlots.length);
    const depAncestors = [...ancestors, binding];
    compileStack.add(binding.identifier);
    try {
      for (let index = 0; index < params.length; index += 1) {
        const thunk = this.#compileAsyncInjectionThunk(params[index]!, compileStack, depth, depAncestors);
        if (thunk === PLAN_RETRY) {
          return thunk;
        }
        depThunks[index] = thunk;
      }
      for (let index = 0; index < accessorSlots.length; index += 1) {
        const dep = this.#compileInjectionThunk(accessorSlots[index]!, compileStack, depth, depAncestors);
        if (dep === PLAN_RETRY) {
          return dep;
        }
        accessorDeps[index] = dep;
      }
    } finally {
      compileStack.delete(binding.identifier);
    }
    const construct = this.#accessorConstruct(invokable, accessorSlots, accessorDeps, depAncestors);
    const factory = (...values: Array<unknown>): unknown => construct(values);
    const nodes = depThunks.map((thunk) => thunk.node);
    if (allSynchronous(depThunks)) {
      return {
        run: () => construct(depThunks.map((thunk) => thunk.run())),
        promiseShape: "never",
        node: { kind: "call", factory, deps: nodes, awaits: false },
      };
    }
    return {
      run: settleThenApply(depThunks, construct),
      promiseShape: "always",
      node: { kind: "call", factory, deps: nodes, awaits: true },
    };
  }

  #compileAsyncResolvedNode(
    binding: Binding & { kind: "resolved" | "resolved-async" },
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
  ): AsyncNodeThunk | null | typeof PLAN_RETRY {
    if (binding.activationHook !== undefined || this.#host.hasActivationHandlers(binding)) {
      return null;
    }
    const factory = binding.factory;
    const depThunks = new Array<AsyncNodeThunk>(binding.deps.length);
    const depAncestors = [...ancestors, binding];
    compileStack.add(binding.identifier);
    try {
      for (let index = 0; index < binding.deps.length; index += 1) {
        const thunk = this.#compileAsyncInjectionThunk(binding.deps[index]!, compileStack, depth, depAncestors);
        if (thunk === PLAN_RETRY) {
          return thunk;
        }
        depThunks[index] = thunk;
      }
    } finally {
      compileStack.delete(binding.identifier);
    }
    // A sync-kind factory may still hand back a promise on this path — the async entry awaits it,
    // so the consumer is told to as well.
    const directShape: ThunkPromiseShape = binding.kind === "resolved-async" ? "always" : "maybe";
    const nodes = depThunks.map((thunk) => thunk.node);
    if (allSynchronous(depThunks)) {
      return {
        run: () => factory(...depThunks.map((thunk) => thunk.run())),
        promiseShape: directShape,
        node: { kind: "call", factory, deps: nodes, awaits: false },
      };
    }
    return {
      run: settleThenApply(depThunks, (values) => factory(...values)),
      promiseShape: "always",
      node: { kind: "call", factory, deps: nodes, awaits: true },
    };
  }

  /** Mirrors {@link InstantiationPlanCompiler.#compileInjectionThunk}, escaping through the async dispatch. */
  #compileAsyncInjectionThunk(
    descriptor: DependencySlot,
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
  ): AsyncDependencyCompileResult {
    const token = descriptor.token;
    const options = injectionSlotToResolveOptions(descriptor);
    if (descriptor.multi) {
      return this.#compileAsyncEscapeThunk(token, ancestors, "all", options);
    }
    if (descriptor.optional) {
      return this.#compileAsyncEscapeThunk(token, ancestors, "optional", options);
    }
    if (options !== undefined) {
      const indexed = this.#host.lookupPathIndependentEntry(token, options);
      if (indexed !== null) {
        return this.#compileAsyncDepThunk(indexed, compileStack, depth, ancestors, options);
      }
      return this.#compileAsyncEscapeThunk(token, ancestors, "single", options);
    }
    const entry = this.#host.lookupDependencyEntry(token);
    if (entry === null) {
      return this.#compileAsyncEscapeThunk(token, ancestors);
    }
    return this.#compileAsyncDepThunk(entry, compileStack, depth, ancestors);
  }

  #compileAsyncDepThunk(
    entry: InstantiationPlanDependencyEntry,
    compileStack: Set<Binding["identifier"]>,
    depth: number,
    ancestors: ReadonlyArray<Binding>,
    options?: ResolveOptions,
  ): AsyncDependencyCompileResult {
    const { binding } = entry;
    if (binding.kind === "constant" && binding.activationHook === undefined) {
      if (!this.#host.hasActivationHandlers(binding)) {
        const value = binding.value;
        // The interpreted path funnels every dependency through an await, which unwraps a
        // promise-valued constant — so one compiles as needing that same await.
        return {
          run: () => value,
          promiseShape: value instanceof Promise ? "always" : "never",
          node: { kind: "value", value },
        };
      }
    }
    const scope = binding.scope;
    if (scope === "singleton") {
      // Cached-singleton read; the cold materialization escapes with the same criteria.
      const escape = this.#compileAsyncEscapeThunk(binding.token, ancestors, "single", options).run;
      const singletonBinding = binding;
      return {
        run: () => {
          const cached = singletonBinding.instance;
          return cached === NO_INSTANCE ? escape() : cached;
        },
        promiseShape: "maybe",
        node: { kind: "singleton", binding: singletonBinding, escape },
      };
    }
    if (scope === "transient" && !compileStack.has(binding.identifier)) {
      let inlined: AsyncNodeThunk | null | typeof PLAN_RETRY = null;
      if (binding.kind === "class") {
        inlined = this.#compileAsyncClassNode(binding, compileStack, depth + 1, ancestors);
      } else if (binding.kind === "resolved" || binding.kind === "resolved-async") {
        inlined = this.#compileAsyncResolvedNode(binding, compileStack, depth + 1, ancestors);
      }
      if (inlined !== null) {
        return inlined;
      }
    }
    return this.#compileAsyncEscapeThunk(binding.token, ancestors, "single", options);
  }
}
