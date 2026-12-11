/**
 * InversifyJS's child entry. Factories bind through `toResolvedValue`, classes through `@injectable` and `@inject` with
 * `reflect-metadata`, applied as a compiler lowers legacy decorators, since Node's type stripping runs none. Every
 * container takes `{ jitless: false }`, its fastest documented configuration. It has no lifetime per child container.
 */
import "reflect-metadata";
import type { BindInWhenOnFluentSyntax, BindOnFluentSyntax, BindWhenOnFluentSyntax, GetOptions } from "inversify";
import { Container, inject, injectable } from "inversify";

import type { Graph, Instance, Node } from "#graph";
import { instance, instanceClass } from "#graph";
import type { PlanOptions } from "#library";
import { hasLifetime } from "#library";
import { runLibrary } from "#run-library";

type Register = (container: Container) => void;

interface Plan {
  readonly keys: Map<string, symbol>;
  readonly registrations: ReadonlyMap<string, Register>;
}

/** The tag a node's `tag` is a value of. */
const ENV = "env";

/** A hoisted optional resolve, as an application passes it. */
const OPTIONAL = { optional: true } as const;

/** Places a node's binding in its slot: a name, a tag value or one parent's dependency. */
function slotted(
  builder: BindWhenOnFluentSyntax<Instance>,
  node: Node,
  keyOf: (id: string) => symbol,
): BindOnFluentSyntax<Instance> {
  if (node.parent !== undefined) {
    return builder.whenParentIs(keyOf(node.parent));
  }
  if (node.name !== undefined) {
    return builder.whenNamed(node.name);
  }
  return node.tag === undefined ? builder : builder.whenTagged(ENV, node.tag);
}

function scoped(
  builder: BindInWhenOnFluentSyntax<Instance>,
  node: Node,
  keyOf: (id: string) => symbol,
  onTeardown: PlanOptions["onTeardown"],
): void {
  if (node.lifetime === "singleton") {
    const singleton = slotted(builder.inSingletonScope(), node, keyOf);
    if (onTeardown !== undefined) {
      singleton.onDeactivation((value) => {
        onTeardown(value);
      });
    }
  } else {
    slotted(builder.inTransientScope(), node, keyOf);
  }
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
    if (node.lifetime === "constant") {
      const value = instance(node.id, []);
      registrations.set(node.id, (container) => {
        slotted(container.bind<Instance>(own).toConstantValue(value), node, keyOf);
      });
    } else if (style === "class") {
      const NodeClass = instanceClass(node.id);
      deps.forEach((dep, index) => {
        inject(dep)(NodeClass, undefined, index);
      });
      injectable()(NodeClass);
      registrations.set(node.id, (container) => {
        scoped(container.bind<Instance>(own).to(NodeClass), node, keyOf, onTeardown);
      });
    } else {
      const factory =
        node.async === true
          ? async (...resolved: Array<Instance>): Promise<Instance> => instance(node.id, resolved)
          : (...resolved: Array<Instance>): Instance => instance(node.id, resolved);
      registrations.set(node.id, (container) => {
        scoped(container.bind<Instance>(own).toResolvedValue(factory, deps), node, keyOf, onTeardown);
      });
    }
  }
  return { keys, registrations };
}

function register(container: Container, { registrations }: Plan, graph: Graph): Container {
  for (const node of graph) {
    registrations.get(node.id)?.(container);
  }
  return container;
}

await runLibrary({
  expresses: (graph) => !hasLifetime(graph, "scoped"),
  plan,
  constrainsParent: true,
  key: ({ keys }, id) => keys.get(id) ?? Symbol(id),
  create: (built, graph) => register(new Container({ jitless: false }), built, graph),
  resolve: (container, key) => container.get<Instance>(key),
  resolveAll: (container, key) => container.getAll<Instance>(key),
  resolveAsync: (container, key) => container.getAsync<Instance>(key),
  resolveOptional: (container, key) => container.get<Instance>(key, OPTIONAL),
  select: (container, { keys }, name, selector) => {
    const key = keys.get(name) ?? Symbol(name);
    const options: GetOptions =
      "name" in selector ? { name: selector.name } : { tag: { key: ENV, value: selector.tag } };
    return () => container.get<Instance>(key, options);
  },
  activate: (container, key, hook) => {
    container.onActivation<Instance>(key, (_, built) => {
      hook(built);
      return built;
    });
  },
  child: (parent, built, graph) => register(new Container({ jitless: false, parent }), built, graph),
  dispose: (container) => {
    container.unbindAll();
  },
});
