/**
 * Brandi's child entry. A factory or a class declares its dependency tokens with `injected()`, and a binding takes it
 * with `toInstance()`. It has no multi-binding, no asynchronous resolve and no teardown.
 */
import type { Container, Token } from "brandi";
import { createContainer, injected, token } from "brandi";

import type { Graph, Instance, Node } from "#graph";
import { instance, instanceClass } from "#graph";
import type { PlanOptions } from "#library";
import { hasCycle } from "#library";
import { runLibrary } from "#run-library";

type Register = (container: Container) => void;

interface Plan {
  readonly tokens: Map<string, Token<Instance>>;
  readonly registrations: ReadonlyMap<string, Register>;
}

function creatorOf(node: Node, style: PlanOptions["style"], deps: ReadonlyArray<Token<Instance>>): object {
  const creator =
    style === "class"
      ? instanceClass(node.id)
      : (...resolved: Array<Instance>): Instance => instance(node.id, resolved);
  injected(creator, ...deps);
  return creator;
}

function plan(graph: Graph, { style }: PlanOptions): Plan {
  const tokens = new Map(graph.map((node) => [node.id, token<Instance>(node.id)]));
  const tokenOf = (id: string): Token<Instance> => tokens.get(id) ?? token<Instance>(id);
  const registrations = new Map<string, Register>();
  for (const node of graph) {
    const own = tokenOf(node.id);
    if (node.lifetime === "constant") {
      const value = instance(node.id, []);
      registrations.set(node.id, (container) => {
        container.bind(own).toConstant(value);
      });
      continue;
    }
    const creator = creatorOf(node, style, node.deps.map(tokenOf));
    const { lifetime } = node;
    registrations.set(node.id, (container) => {
      const scope = container.bind(own).toInstance(creator as () => Instance);
      if (lifetime === "singleton") {
        scope.inSingletonScope();
      } else if (lifetime === "scoped") {
        scope.inContainerScope();
      } else {
        scope.inTransientScope();
      }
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
  // It detects no cycle: resolving one overflows the stack rather than throwing its own error.
  expresses: (graph) => !hasCycle(graph),
  plan,
  key: ({ tokens }, id) => tokens.get(id) ?? token<Instance>(id),
  create: (built, graph) => register(createContainer(), built, graph),
  resolve: (container, key) => container.get(key),
  resolveOptional: (container, key) => container.get(key.optional),
  child: (parent, built, graph) => register(createContainer().extend(parent), built, graph),
});
