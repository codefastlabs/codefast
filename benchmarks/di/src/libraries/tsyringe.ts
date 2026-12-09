/**
 * tsyringe's child entry. Factories register through `useFactory` with its caching wrappers, classes through
 * `@injectable` and `@inject` with `reflect-metadata`, applied as a compiler lowers legacy decorators, since Node's type
 * stripping runs none. A container disposes only the instances it constructed, so a singleton with a teardown is a
 * class with a `dispose()` method.
 */
import "reflect-metadata";
import type { DependencyContainer, FactoryFunction } from "tsyringe";
import {
  container as root,
  inject,
  injectable,
  instanceCachingFactory,
  instancePerContainerCachingFactory,
  Lifecycle,
} from "tsyringe";

import type { Graph, Instance, InstanceClass, Lifetime } from "#graph";
import { instance, instanceClass } from "#graph";
import type { PlanOptions } from "#library";
import { hasCycle } from "#library";
import { runLibrary } from "#run-library";

type Register = (container: DependencyContainer) => void;

interface Plan {
  readonly keys: Map<string, symbol>;
  readonly registrations: ReadonlyMap<string, Register>;
}

const LIFECYCLES: Readonly<Record<Exclude<Lifetime, "constant">, Lifecycle>> = {
  singleton: Lifecycle.Singleton,
  scoped: Lifecycle.ContainerScoped,
  transient: Lifecycle.Transient,
};

function cached(factory: FactoryFunction<Instance>, lifetime: Lifetime): FactoryFunction<Instance> {
  if (lifetime === "singleton") {
    return instanceCachingFactory(factory);
  }
  return lifetime === "scoped" ? instancePerContainerCachingFactory(factory) : factory;
}

/** A node's class carrying `dispose()`, the teardown a tsyringe container calls on what it built. */
function disposable(id: string, onTeardown: (torn: Instance) => void): InstanceClass {
  return class extends instanceClass(id) {
    dispose(): void {
      onTeardown(this);
    }
  };
}

function plan(graph: Graph, { style, onTeardown }: PlanOptions): Plan {
  const keys = new Map<string, symbol>();
  for (const node of graph) {
    const name = node.token ?? node.id;
    const own = keys.get(name) ?? Symbol(name);
    keys.set(name, own);
    keys.set(node.id, own);
  }
  const keyOf = (id: string): symbol => keys.get(id) ?? Symbol(id);
  const registrations = new Map<string, Register>();
  for (const node of graph) {
    const own = keyOf(node.id);
    const deps = node.deps.map(keyOf);
    const { lifetime } = node;
    if (lifetime === "constant") {
      const value = instance(node.id, []);
      registrations.set(node.id, (container) => {
        container.register<Instance>(own, { useValue: value });
      });
    } else if (style === "class" || (onTeardown !== undefined && lifetime === "singleton")) {
      const NodeClass = onTeardown === undefined ? instanceClass(node.id) : disposable(node.id, onTeardown);
      deps.forEach((dep, index) => {
        inject(dep)(NodeClass, undefined, index);
      });
      injectable()(NodeClass);
      registrations.set(node.id, (container) => {
        container.register<Instance>(own, { useClass: NodeClass }, { lifecycle: LIFECYCLES[lifetime] });
      });
    } else {
      const factory: FactoryFunction<Instance> = (container) =>
        instance(
          node.id,
          deps.map((dep) => container.resolve<Instance>(dep)),
        );
      registrations.set(node.id, (container) => {
        // Wrapped per registration: a caching wrapper keeps its instance, so one shared across containers would hand a
        // cold container the singleton a previous one built.
        container.register<Instance>(own, { useFactory: cached(factory, lifetime) });
      });
    }
  }
  return { keys, registrations };
}

function register(container: DependencyContainer, { registrations }: Plan, graph: Graph): DependencyContainer {
  for (const node of graph) {
    registrations.get(node.id)?.(container);
  }
  return container;
}

await runLibrary({
  // It detects no cycle: resolving one overflows the stack rather than throwing its own error.
  expresses: (graph) => !hasCycle(graph),
  plan,
  key: ({ keys }, id) => keys.get(id) ?? Symbol(id),
  // The global container is the root every application registers into; a child of it starts empty.
  create: (built, graph) => register(root.createChildContainer(), built, graph),
  resolve: (container, key) => container.resolve<Instance>(key),
  resolveAll: (container, key) => container.resolveAll<Instance>(key),
  activate: (container, key, hook) => {
    container.afterResolution<Instance>(
      key,
      (_, built) => {
        if (!Array.isArray(built)) {
          hook(built);
        }
      },
      { frequency: "Always" },
    );
  },
  child: (parent, built, graph) => register(parent.createChildContainer(), built, graph),
  dispose: (container) => container.dispose(),
});
