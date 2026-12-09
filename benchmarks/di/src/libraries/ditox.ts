/**
 * Ditox's child entry. A factory declares its dependency tokens with `injectable()`, a class with `injectableClass()`,
 * and `bindFactory()` takes either with its scope. It has no multi-binding, no asynchronous resolve and no lifetime
 * per child container.
 */
import type { Container, FactoryOptions, Token } from "ditox";
import { createContainer, injectable, injectableClass, token } from "ditox";

import type { Graph, Instance } from "#graph";
import { instance, instanceClass } from "#graph";
import type { PlanOptions } from "#library";
import { hasCycle, hasLifetime } from "#library";
import { runLibrary } from "#run-library";

type Register = (container: Container) => void;

interface Plan {
  readonly tokens: Map<string, Token<Instance>>;
  readonly registrations: ReadonlyMap<string, Register>;
}

function plan(graph: Graph, { style, onTeardown }: PlanOptions): Plan {
  const tokens = new Map(graph.map((node) => [node.id, token<Instance>(node.id)]));
  const tokenOf = (id: string): Token<Instance> => tokens.get(id) ?? token<Instance>(id);
  const registrations = new Map<string, Register>();
  for (const node of graph) {
    const own = tokenOf(node.id);
    const { lifetime } = node;
    if (lifetime === "constant") {
      const value = instance(node.id, []);
      registrations.set(node.id, (container) => {
        container.bindValue(own, value);
      });
      continue;
    }
    const deps = node.deps.map(tokenOf);
    const factory =
      style === "class"
        ? injectableClass(instanceClass(node.id), ...deps)
        : injectable((...resolved: Array<Instance>): Instance => instance(node.id, resolved), ...deps);
    const options: FactoryOptions<Instance> =
      lifetime === "transient"
        ? { scope: "transient" }
        : onTeardown === undefined
          ? { scope: "singleton" }
          : { scope: "singleton", onRemoved: onTeardown };
    registrations.set(node.id, (container) => {
      container.bindFactory(own, factory, options);
    });
  }
  return { tokens, registrations };
}

function register(container: Container, { registrations }: Plan, graph: Graph): Container {
  for (const node of graph) {
    registrations.get(node.id)?.(container);
  }
  return container;
}

await runLibrary({
  // Its `scoped` caches in the container that owns the binding, so a parent's binding is never fresh per child.
  // It detects no cycle either: resolving one overflows the stack rather than throwing its own error.
  expresses: (graph) => !hasLifetime(graph, "scoped") && !hasCycle(graph),
  plan,
  key: ({ tokens }, id) => tokens.get(id) ?? token<Instance>(id),
  create: (built, graph) => register(createContainer(), built, graph),
  resolve: (container, key) => container.resolve(key),
  resolveOptional: (container, key) => container.get(key),
  child: (parent, built, graph) => register(createContainer(parent), built, graph),
  dispose: (container) => {
    container.removeAll();
  },
});
