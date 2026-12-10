/**
 * injection-js's child entry. Factories are `useFactory` providers with their `deps`, classes `useClass` providers
 * declared with `@Injectable` and `@Inject` over `reflect-metadata`, applied as a compiler lowers legacy decorators,
 * since Node's type stripping runs none.
 *
 * @remarks Its injector caches every provider it resolves, so a transient service exists only where nothing depends
 * on it: the suite builds one with `instantiateResolved`, and a graph with a transient dependency, a transient
 * collection member or a lifetime per child reads `—`. It has no asynchronous resolve and no teardown.
 */
import "reflect-metadata";
import type { Provider, ResolvedReflectiveProvider } from "injection-js";
import { Inject, Injectable, InjectionToken, ReflectiveInjector } from "injection-js";

import type { Graph, Instance } from "#graph";
import { instance, instanceClass } from "#graph";
import type { PlanOptions } from "#library";
import { hasLifetime, hasTransientDependency } from "#library";
import { runLibrary } from "#run-library";

interface Plan {
  readonly tokens: Map<string, InjectionToken<Instance>>;
  readonly providers: ReadonlyMap<string, Provider>;
  /** Each transient node's provider, resolved once, as `instantiateResolved` takes it. */
  readonly transient: ReadonlyMap<string, ResolvedReflectiveProvider>;
}

/** A token to resolve, and for a transient node the provider to instantiate afresh. */
interface Key {
  readonly token: InjectionToken<Instance>;
  readonly transient: ResolvedReflectiveProvider | undefined;
}

function plan(graph: Graph, { style }: PlanOptions): Plan {
  const tokens = new Map<string, InjectionToken<Instance>>();
  for (const node of graph) {
    const name = node.token ?? node.id;
    const own = tokens.get(name) ?? new InjectionToken<Instance>(name);
    tokens.set(name, own);
    tokens.set(node.id, own);
  }
  const tokenOf = (id: string): InjectionToken<Instance> => tokens.get(id) ?? new InjectionToken<Instance>(id);
  const providers = new Map<string, Provider>();
  const transient = new Map<string, ResolvedReflectiveProvider>();
  for (const node of graph) {
    const provide = tokenOf(node.id);
    const deps = node.deps.map(tokenOf);
    const multi = node.many === true;
    let provider: Provider;
    if (node.lifetime === "constant") {
      provider = { provide, useValue: instance(node.id, []), multi };
    } else if (style === "class") {
      const NodeClass = instanceClass(node.id);
      deps.forEach((dep, index) => {
        (Inject(dep) as ParameterDecorator)(NodeClass, undefined, index);
      });
      Injectable()(NodeClass);
      provider = { provide, useClass: NodeClass, multi };
    } else {
      provider = {
        provide,
        useFactory: (...resolved: Array<Instance>): Instance => instance(node.id, resolved),
        deps,
        multi,
      };
    }
    providers.set(node.id, provider);
    if (node.lifetime === "transient") {
      const [resolved] = ReflectiveInjector.resolve([provider]);
      if (resolved !== undefined) {
        transient.set(node.id, resolved);
      }
    }
  }
  return { tokens, providers, transient };
}

function providersOf({ providers }: Plan, graph: Graph): Array<Provider> {
  return graph.flatMap((node) => providers.get(node.id) ?? []);
}

await runLibrary({
  // A multi provider is cached like any other, so a transient collection member is out of reach as well.
  expresses: (graph) =>
    !hasTransientDependency(graph) &&
    !hasLifetime(graph, "scoped") &&
    !graph.some((node) => node.many === true && node.lifetime === "transient"),
  plan,
  key: ({ tokens, transient }, id): Key => ({
    token: tokens.get(id) ?? new InjectionToken<Instance>(id),
    transient: transient.get(id),
  }),
  create: (built, graph) => ReflectiveInjector.resolveAndCreate(providersOf(built, graph)),
  resolve: (injector, { token, transient }) =>
    transient === undefined ? injector.get(token) : (injector.instantiateResolved(transient) as Instance),
  resolveOptional: (injector, { token }) => (injector.get(token, null) as Instance | null) ?? undefined,
  resolveAll: (injector, { token }) => injector.get(token) as ReadonlyArray<Instance>,
  child: (parent, built, graph) => parent.resolveAndCreateChild(providersOf(built, graph)),
});
