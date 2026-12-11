/**
 * `@codefast/di`'s child entry, the subject. Factories bind through `toResolved`, classes through `@injectable` and
 * `.to()`; Node's type stripping runs no decorators, so each class is decorated as a compiler lowers it.
 */
import type { BindingBuilder, BindToBuilder, Container, ResolveOptions, Token } from "@codefast/di";
import { Container as Containers, injectable, tag, token, whenParentIs } from "@codefast/di";

import type { Graph, Instance, Node } from "#graph";
import { instance, instanceClass } from "#graph";
import type { PlanOptions, Selector } from "#library";
import { runLibrary } from "#run-library";

/** Registers one node into a container. */
type Register = (container: Container) => void;

interface Plan {
  readonly tokens: Map<string, Token<Instance>>;
  readonly registrations: ReadonlyMap<string, Register>;
}

/** The tag key a node's `tag` is a value of, declared once as an application declares its tag keys. */
const ENV = tag<string>("env");

/** The decorator metadata key `@codefast/di` reads, as a compiler without `Symbol.metadata` supplies it. */
const METADATA: symbol = (Symbol as { readonly metadata?: symbol }).metadata ?? Symbol.for("Symbol.metadata");

/**
 * Applies `@injectable(deps)` to `target` the way a compiler lowers a standard class decorator: one metadata object,
 * the decorator called with it, then the object installed on the class.
 */
function decorate(target: new (...args: Array<Instance>) => Instance, deps: ReadonlyArray<Token<Instance>>): void {
  const metadata: DecoratorMetadataObject = Object.create(null) as DecoratorMetadataObject;
  const context: ClassDecoratorContext = {
    kind: "class",
    name: target.name,
    metadata,
    addInitializer: () => undefined,
  };
  (injectable(deps) as (value: typeof target, context: ClassDecoratorContext) => void)(target, context);
  Object.defineProperty(target, METADATA, { value: metadata, configurable: true, enumerable: true, writable: true });
}

function scoped<Value>(builder: BindingBuilder<Value>, node: Node, onTeardown: PlanOptions["onTeardown"]): void {
  if (node.lifetime === "singleton") {
    const singleton = builder.singleton();
    if (onTeardown !== undefined) {
      singleton.onDeactivation((value) => {
        onTeardown(value as Instance);
      });
    }
  } else if (node.lifetime === "scoped") {
    builder.scoped();
  } else {
    builder.transient();
  }
}

/**
 * Places a node's binding in its slot — a collection member, a name, a tag value, one parent's dependency — before its
 * `to*()` step.
 */
function slotted(
  builder: BindToBuilder<Instance>,
  node: Node,
  tokenOf: (id: string) => Token<Instance>,
): BindToBuilder<Instance> {
  if (node.many === true) {
    return builder.many();
  }
  if (node.name !== undefined) {
    builder.whenNamed(node.name);
  }
  if (node.tag !== undefined) {
    builder.whenTagged(ENV.of(node.tag));
  }
  if (node.parent !== undefined) {
    builder.when(whenParentIs(tokenOf(node.parent)));
  }
  return builder;
}

function plan(graph: Graph, { style, onTeardown }: PlanOptions): Plan {
  const tokens = new Map<string, Token<Instance>>();
  for (const node of graph) {
    const name = node.token ?? node.id;
    const own = tokens.get(name) ?? token<Instance>(name);
    tokens.set(name, own);
    tokens.set(node.id, own);
  }
  const tokenOf = (id: string): Token<Instance> => tokens.get(id) ?? token<Instance>(id);
  const registrations = new Map<string, Register>();
  for (const node of graph) {
    const own = tokenOf(node.id);
    const deps = node.deps.map(tokenOf);
    if (node.lifetime === "constant") {
      const value = instance(node.id, []);
      registrations.set(node.id, (container) => {
        slotted(container.bind(own), node, tokenOf).toConstantValue(value);
      });
    } else if (node.async === true) {
      const factory = async (...resolved: Array<Instance>): Promise<Instance> => instance(node.id, resolved);
      registrations.set(node.id, (container) => {
        scoped(slotted(container.bind(own), node, tokenOf).toResolvedAsync(factory, deps), node, onTeardown);
      });
    } else if (style === "class") {
      const NodeClass = instanceClass(node.id);
      decorate(NodeClass, deps);
      registrations.set(node.id, (container) => {
        scoped(slotted(container.bind(own), node, tokenOf).to(NodeClass), node, onTeardown);
      });
    } else {
      const factory = (...resolved: Array<Instance>): Instance => instance(node.id, resolved);
      registrations.set(node.id, (container) => {
        scoped(slotted(container.bind(own), node, tokenOf).toResolved(factory, deps), node, onTeardown);
      });
    }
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
  plan,
  constrainsParent: true,
  key: ({ tokens }, id) => tokens.get(id) ?? token<Instance>(id),
  create: (built, graph) => register(Containers.create(), built, graph),
  resolve: (container, key) => container.resolve(key),
  resolveAll: (container, key) => container.resolveAll(key),
  resolveAsync: (container, key) => container.resolveAsync(key),
  resolveOptional: (container, key) => container.resolveOptional(key),
  select: (container, { tokens }, name, selector: Selector) => {
    const key = tokens.get(name) ?? token<Instance>(name);
    const options: ResolveOptions = "name" in selector ? { name: selector.name } : { tag: ENV.of(selector.tag) };
    return () => container.resolve(key, options);
  },
  activate: (container, key, hook) => {
    container.onActivation(key, (_, built) => {
      hook(built);
      return built;
    });
  },
  child: (parent, built, graph) => register(parent.createChild(), built, graph),
  // `disposeAsync()` is its only end of a container: there is no synchronous `dispose()`, because a deactivation hook may
  // return a promise, and a child's scoped and own singletons are deactivated here. So a request row times this promise
  // against ditox's synchronous `removeAll()` and against brandi and injection-js, which end a child by dropping it.
  dispose: (container) => container.disposeAsync(),
});
