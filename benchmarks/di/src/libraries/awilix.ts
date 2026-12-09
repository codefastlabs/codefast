/**
 * Awilix's child entry, in its default proxy injection mode: a factory or a class constructor receives the cradle and
 * reads its dependencies off it by name. It has no multi-binding and no asynchronous resolve.
 */
import type { AwilixContainer, BuildResolver, DisposableResolver, LifetimeType, Resolver } from "awilix";
import { asClass, asFunction, asValue, createContainer, InjectionMode, Lifetime } from "awilix";

import type { Graph, Instance } from "#graph";
import { instance } from "#graph";
import type { PlanOptions } from "#library";
import { runLibrary } from "#run-library";

/** What a proxy-mode service is handed: the container's cradle, every registration by name. */
type Cradle = Readonly<Record<string, Instance>>;

/** A hoisted optional resolve, as an application passes it. */
const OPTIONAL = { allowUnregistered: true } as const;

type Plan = ReadonlyMap<string, () => Resolver<Instance>>;

const LIFETIMES: Readonly<Record<"singleton" | "scoped" | "transient", LifetimeType>> = {
  singleton: Lifetime.SINGLETON,
  scoped: Lifetime.SCOPED,
  transient: Lifetime.TRANSIENT,
};

/** A node's class as an awilix application writes it: its constructor reads the cradle. */
function cradleClass(id: string, deps: ReadonlyArray<string>): new (cradle: Cradle) => Instance {
  return class GraphNode implements Instance {
    readonly id = id;
    readonly deps: ReadonlyArray<Instance>;
    constructor(cradle: Cradle) {
      this.deps = deps.map((dep) => cradle[dep] as Instance);
    }
  };
}

function plan(graph: Graph, { style, onTeardown }: PlanOptions): Plan {
  const resolvers = new Map<string, () => Resolver<Instance>>();
  for (const node of graph) {
    const { id, deps, lifetime } = node;
    if (lifetime === "constant") {
      const value = instance(id, []);
      resolvers.set(id, () => asValue(value));
      continue;
    }
    const options = { lifetime: LIFETIMES[lifetime] };
    const NodeClass = cradleClass(id, deps);
    const factory = (cradle: Cradle): Instance =>
      instance(
        id,
        deps.map((dep) => cradle[dep] as Instance),
      );
    const build = (): BuildResolver<Instance> & DisposableResolver<Instance> =>
      style === "class" ? asClass(NodeClass, options) : asFunction(factory, options);
    resolvers.set(
      id,
      onTeardown === undefined || lifetime !== "singleton" ? build : () => build().disposer(onTeardown),
    );
  }
  return resolvers;
}

function register<Container extends AwilixContainer>(container: Container, resolvers: Plan, graph: Graph): Container {
  for (const node of graph) {
    const resolver = resolvers.get(node.id);
    if (resolver !== undefined) {
      container.register(node.id, resolver());
    }
  }
  return container;
}

await runLibrary({
  plan,
  key: (_, id) => id,
  create: (resolvers, graph) => register(createContainer({ injectionMode: InjectionMode.PROXY }), resolvers, graph),
  resolve: (container, key) => container.resolve<Instance>(key),
  resolveOptional: (container, key) => container.resolve<Instance | undefined>(key, OPTIONAL),
  child: (parent, resolvers, graph) => register(parent.createScope(), resolvers, graph),
  dispose: (container) => container.dispose(),
});
