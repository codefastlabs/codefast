/** The dependency graph every row registers, what resolving it returns, and the digest every library must match. */

/**
 * How long one node's value lives: a value bound as is, one per container tree, one per child container, or a new
 * one on every resolve.
 *
 * @since 0.11.4
 */
export type Lifetime = "constant" | "singleton" | "scoped" | "transient";

/**
 * One service of a graph.
 *
 * @since 0.11.4
 */
export interface Node {
  readonly id: string;
  readonly lifetime: Lifetime;
  /** Ids of earlier nodes, in the order the service receives them. */
  readonly deps: ReadonlyArray<string>;
  /** Whether its factory returns a promise, so only an asynchronous resolve can build it. */
  readonly async?: boolean | undefined;
  /** The token it is registered under, shared with other nodes, in place of its own id. */
  readonly token?: string | undefined;
  /** Whether it is one member of a collection on its token, which only a resolve of every member returns. */
  readonly many?: boolean | undefined;
  /** The name it is registered with on its token, which a resolve asks for. */
  readonly name?: string | undefined;
  /** The value of the `env` tag it is registered with on its token, which a resolve asks for. */
  readonly tag?: string | undefined;
  /**
   * The node whose dependency on its token it alone answers, as a binding constrained to one parent; the parent's own
   * `deps` name this node's id.
   */
  readonly parent?: string | undefined;
}

/**
 * A graph in registration order: every node's dependencies come before it.
 *
 * @since 0.11.4
 */
export type Graph = ReadonlyArray<Node>;

/**
 * What every library builds for a node: its id and the instances it was handed, as a class or a factory keeps them.
 *
 * @since 0.11.4
 */
export interface Instance {
  readonly id: string;
  readonly deps: ReadonlyArray<Instance>;
}

/**
 * The value a factory returns for a node.
 *
 * @since 0.11.4
 */
export function instance(id: string, deps: ReadonlyArray<Instance>): Instance {
  return { id, deps };
}

/**
 * A node's class, as an application writes it with no container in view: it keeps its constructor arguments.
 *
 * @since 0.11.4
 */
export type InstanceClass = new (...deps: Array<Instance>) => Instance;

/**
 * Creates the plain class of one node, for a library to wire with its own decorators or registration.
 *
 * @since 0.11.4
 */
export function instanceClass(id: string): InstanceClass {
  return class GraphNode implements Instance {
    readonly id = id;
    readonly deps: ReadonlyArray<Instance>;
    constructor(...deps: Array<Instance>) {
      this.deps = deps;
    }
  };
}

/**
 * Writes instances as one line each, numbering every object on first sight: an instance met again reads `#n`.
 *
 * @remarks The numbering spans one call's output, so a singleton or scoped instance shared inside it reads `#n` where
 * a transient one is written out again; that is how a digest tells lifetimes apart, not only shapes.
 *
 * @since 0.11.4
 */
export function instancesDigest(instances: ReadonlyArray<Instance>): string {
  const seen = new Map<Instance, number>();
  const write = (node: Instance): string => {
    const index = seen.get(node);
    if (index !== undefined) {
      return `#${String(index)}`;
    }
    seen.set(node, seen.size);
    return node.deps.length === 0 ? node.id : `${node.id}(${node.deps.map(write).join(",")})`;
  };
  return instances.map(write).join("\n");
}

/**
 * Every instance `instances` holds, their dependencies included.
 *
 * @since 0.11.4
 */
export function everyInstance(instances: ReadonlyArray<Instance>): Set<Instance> {
  const seen = new Set<Instance>();
  const visit = (node: Instance): void => {
    if (!seen.has(node)) {
      seen.add(node);
      node.deps.forEach(visit);
    }
  };
  instances.forEach(visit);
  return seen;
}

/**
 * The ids of instances torn down, sorted: libraries tear down in different orders, and the order is not the work.
 *
 * @since 0.11.4
 */
export function teardownDigest(instances: ReadonlyArray<Instance>): string {
  return instances
    .map((node) => node.id)
    .sort()
    .join(",");
}

/**
 * Resolves graphs the way a container should, one cache per lifetime, so a row's expected output comes from its graph
 * rather than from whichever library runs first.
 *
 * @since 0.11.4
 */
export class GraphModel {
  readonly #nodes = new Map<string, Node>();
  readonly #root = new Map<string, Instance>();
  #childIds: ReadonlySet<string> = new Set();
  #child = new Map<string, Instance>();

  constructor(graph: Graph) {
    for (const node of graph) {
      this.#nodes.set(node.id, node);
    }
  }

  /** Starts a new child container with `childGraph` registered in it: its own and scoped instances start afresh. */
  enterChild(childGraph: Graph): void {
    for (const node of childGraph) {
      this.#nodes.set(node.id, node);
    }
    this.#childIds = new Set(childGraph.map((node) => node.id));
    this.#child = new Map();
  }

  resolve(id: string): Instance {
    const node = this.#nodes.get(id);
    if (node === undefined) {
      throw new Error(`No node "${id}" in the graph`);
    }
    if (node.lifetime === "transient") {
      return this.#build(node);
    }
    const cache = node.lifetime === "scoped" || this.#childIds.has(id) ? this.#child : this.#root;
    const cached = cache.get(id);
    if (cached !== undefined) {
      return cached;
    }
    const built = this.#build(node);
    cache.set(id, built);
    return built;
  }

  /** Every collection member registered under `token`, in registration order. */
  resolveAll(token: string): Array<Instance> {
    return [...this.#nodes.values()]
      .filter((node) => node.many === true && node.token === token)
      .map((node) => this.resolve(node.id));
  }

  #build(node: Node): Instance {
    return instance(
      node.id,
      node.deps.map((dep) => this.resolve(dep)),
    );
  }
}
