/** The surface every container library offers the suite. */
import type { Graph, Instance } from "#graph";

/**
 * How a graph's services are declared: factories handed their dependencies, or classes wired in the library's idiom.
 *
 * @since 0.11.4
 */
export type Style = "factory" | "class";

/**
 * Which registration on a shared token a resolve asks for: the one with a name, or with a value of the `env` tag.
 *
 * @since 0.11.4
 */
export type Selector = { readonly name: string } | { readonly tag: string };

/**
 * What `plan` is asked for beside the graph.
 *
 * @since 0.11.4
 */
export interface PlanOptions {
  readonly style: Style;
  /** Called with each singleton as the container tears it down; registered only when given. */
  readonly onTeardown?: ((instance: Instance) => void) | undefined;
}

/**
 * One library as the scenarios drive it.
 *
 * @typeParam Plan - What an application defines once at module load for a graph: its tokens, its classes and their
 * decorator metadata. It is built outside every timed loop.
 * @typeParam Container - A container, or a child container, holding a graph's registrations.
 * @typeParam Key - What an application holds to resolve one node: a token, a class or a name.
 *
 * @remarks A library that cannot express a workload leaves its method out, or answers `false` from `expresses`, and
 * every scenario needing it reads `—` for that library.
 *
 * @since 0.11.4
 */
export interface DiLibrary<Plan, Container, Key> {
  /** Whether the library can register every node of `graph` with its lifetime; true when left out. */
  readonly expresses?: ((graph: Graph) => boolean) | undefined;
  /** Defines every node a row uses, in a parent container and its children alike. */
  readonly plan: (graph: Graph, options: PlanOptions) => Plan;
  /** The key for node `id`, which may be one the plan never defined. */
  readonly key: (plan: Plan, id: string) => Key;
  /** A new container with the nodes of `graph` registered, each as the plan defines it. */
  readonly create: (plan: Plan, graph: Graph) => Container;
  readonly resolve: (container: Container, key: Key) => Instance;
  /** Every member registered under the collection `key`. */
  readonly resolveAll?: ((container: Container, key: Key) => ReadonlyArray<Instance>) | undefined;
  readonly resolveAsync?: ((container: Container, key: Key) => Promise<Instance>) | undefined;
  /** The instance for `key`, or `undefined` when nothing is registered for it, through the library's optional resolve. */
  readonly resolveOptional?: ((container: Container, key: Key) => Instance | undefined) | undefined;
  /**
   * Prepares a resolve of the registration on `token` that `selector` names, outside the timed loop: the options an
   * application would hoist are built here, and the returned function is the resolve.
   */
  readonly select?:
    | ((container: Container, plan: Plan, token: string, selector: Selector) => () => Instance)
    | undefined;
  /** Registers `hook` to run on every instance the container activates for `key`. */
  readonly activate?: ((container: Container, key: Key, hook: (instance: Instance) => void) => void) | undefined;
  /** A new child of `parent` with the nodes of `graph` registered in it. */
  readonly child?: ((parent: Container, plan: Plan, graph: Graph) => Container) | undefined;
  /** Whether the library can register a node for one parent's dependency alone, which a `parent` node asks for. */
  readonly constrainsParent?: boolean | undefined;
  /** Ends a container in the library's own idiom, tearing down what it built; a returned promise is awaited. */
  readonly dispose?: ((container: Container) => void | Promise<void>) | undefined;
}

/**
 * Whether `graph` has a node an application builds with an async factory.
 *
 * @since 0.11.4
 */
export function hasAsync(graph: Graph): boolean {
  return graph.some((node) => node.async === true);
}

/**
 * Whether a node of `graph` answers only one parent's dependency on its token.
 *
 * @since 0.11.4
 */
export function hasParentConstraint(graph: Graph): boolean {
  return graph.some((node) => node.parent !== undefined);
}

/**
 * Whether a transient node of `graph` is another node's dependency, which a per-injector cache cannot express.
 *
 * @since 0.11.4
 */
export function hasTransientDependency(graph: Graph): boolean {
  const transient = new Set(graph.filter((node) => node.lifetime === "transient").map((node) => node.id));
  return graph.some((node) => node.deps.some((dep) => transient.has(dep)));
}

/**
 * Whether a node of `graph` depends on itself, or on one registered after it, closing a cycle.
 *
 * @since 0.11.4
 */
export function hasCycle(graph: Graph): boolean {
  const ids = new Set(graph.map((node) => node.id));
  const earlier = new Set<string>();
  return graph.some((node) => {
    // A dependency outside the graph lives in a parent container, so it cannot close a cycle here.
    const closes = node.deps.some((dep) => ids.has(dep) && !earlier.has(dep));
    earlier.add(node.id);
    return closes;
  });
}

/**
 * Whether `graph` has a node with `lifetime`.
 *
 * @since 0.11.4
 */
export function hasLifetime(graph: Graph, lifetime: Graph[number]["lifetime"]): boolean {
  return graph.some((node) => node.lifetime === lifetime);
}
