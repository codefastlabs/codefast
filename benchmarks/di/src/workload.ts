/** What a scenario does with a graph, how that becomes the function each library times, and what it must return. */
import type { Builder } from "@internal/bench/scenario";

import type { Graph, Instance } from "#graph";
import { GraphModel, instancesDigest, teardownDigest } from "#graph";
import type { DiLibrary, Selector, Style } from "#library";
import { hasAsync, hasParentConstraint } from "#library";

/**
 * What one scenario does; one timed call runs it once and returns what it resolved.
 *
 * @since 0.11.4
 */
export type Workload =
  | {
      /** Resolves `entries` from one container built before timing, or, `cold`, from a new one built per call. */
      readonly kind: "resolve";
      readonly graph: Graph;
      readonly style: Style;
      readonly entries: ReadonlyArray<string>;
      readonly cold: boolean;
    }
  | {
      /**
       * Serves `requests` requests from a container built before timing: each creates a child, registers `request` in
       * it and resolves `entries` from it. With `end`, each child is then ended in the library's idiom, awaited where
       * that is asynchronous; without it, the child is dropped, which every library does alike.
       */
      readonly kind: "request";
      readonly graph: Graph;
      readonly request: Graph;
      readonly entries: ReadonlyArray<string>;
      readonly requests: number;
      readonly end: boolean;
    }
  | {
      /** Resolves `entries` asynchronously from one container built before timing, awaiting each. */
      readonly kind: "async";
      readonly graph: Graph;
      readonly entries: ReadonlyArray<string>;
    }
  | {
      /** Resolves every member on `token`, from one container built before timing or, `cold`, a new one. */
      readonly kind: "collection";
      readonly graph: Graph;
      readonly token: string;
      readonly cold: boolean;
    }
  | {
      /** Resolves `id` through the library's optional resolve, from one container built before timing. */
      readonly kind: "optional";
      readonly graph: Graph;
      readonly id: string;
    }
  | {
      /** Resolves the registration on `token` that `selector` names, from one container built before timing. */
      readonly kind: "select";
      readonly graph: Graph;
      readonly token: string;
      readonly selector: Selector;
    }
  | {
      /**
       * Resolves `entries` from one container built before timing, with a hook on each entry's key registered before
       * timing, and returns every instance the hooks were handed.
       */
      readonly kind: "activation";
      readonly graph: Graph;
      readonly entries: ReadonlyArray<string>;
    }
  | {
      /** Builds a container, resolves every node, ends it, and returns every singleton it tore down. */
      readonly kind: "teardown";
      readonly graph: Graph;
    }
  | {
      /**
       * Resolves `id`, which the graph cannot build — never registered, or in a cycle — and returns whether the library
       * threw its own error.
       */
      readonly kind: "throws";
      readonly graph: Graph;
      readonly id: string;
    };

/** What a failing resolve returns when the library threw its own error, the only answer the suite accepts. */
const THREW = "threw";

/** What it returns when the engine overflowed its stack instead: a cycle the library never detected. */
const OVERFLOWED = "overflowed";

/** What it returns on a language error, an adapter's or a library's bug rather than its report. */
const BROKE = "broke";

function resolveEach<Plan, Container, Key>(
  library: DiLibrary<Plan, Container, Key>,
  container: Container,
  keys: ReadonlyArray<Key>,
): Array<Instance> {
  return keys.map((key) => library.resolve(container, key));
}

function builderForResolve<Plan, Container, Key>(
  library: DiLibrary<Plan, Container, Key>,
  workload: Extract<Workload, { kind: "resolve" }>,
): Builder<Array<Instance>> {
  return () => {
    const plan = library.plan(workload.graph, { style: workload.style });
    const keys = workload.entries.map((id) => library.key(plan, id));
    if (workload.cold) {
      return () => resolveEach(library, library.create(plan, workload.graph), keys);
    }
    const container = library.create(plan, workload.graph);
    return () => resolveEach(library, container, keys);
  };
}

/**
 * Returns the builder that times `workload` on `library`, or `undefined` when the library cannot express it.
 *
 * @remarks Every plan — tokens, classes, decorator metadata — is built outside the timed loop, as an application
 * defines them once at module load; a cold row times the container and its registrations, not the declarations.
 *
 * @since 0.11.4
 */
export function builderFor<Plan, Container, Key>(
  library: DiLibrary<Plan, Container, Key>,
  workload: Workload,
): Builder | undefined {
  const graphs = workload.kind === "request" ? [workload.graph, workload.request] : [workload.graph];
  if (library.expresses !== undefined && !graphs.every((graph) => library.expresses?.(graph) === true)) {
    return undefined;
  }
  if (library.constrainsParent !== true && graphs.some(hasParentConstraint)) {
    return undefined;
  }
  if (workload.kind !== "async" && hasAsync(workload.graph)) {
    return undefined;
  }
  switch (workload.kind) {
    case "resolve":
      return builderForResolve(library, workload);
    case "request": {
      const { child } = library;
      // A row that ends its children reads `—` for a library with no teardown, rather than timing less work.
      const dispose = workload.end ? library.dispose : undefined;
      if (child === undefined || (workload.end && dispose === undefined)) {
        return undefined;
      }
      return () => {
        const plan = library.plan([...workload.graph, ...workload.request], { style: "factory" });
        const keys = workload.entries.map((id) => library.key(plan, id));
        const parent = library.create(plan, workload.graph);
        return () => {
          const out: Array<Instance> = [];
          // A library whose teardown is asynchronous is timed until it settles, so every side times its whole teardown;
          // one pending end is awaited as it is, and only a second joins it, so no row times a wrapper it does not need.
          let ending: Promise<unknown> | undefined;
          for (let request = 0; request < workload.requests; request += 1) {
            const scope = child(parent, plan, workload.request);
            for (const key of keys) {
              out.push(library.resolve(scope, key));
            }
            const ended = dispose?.(scope);
            if (ended !== undefined) {
              ending = ending === undefined ? ended : Promise.all([ending, ended]);
            }
          }
          return ending === undefined ? out : ending.then(() => out);
        };
      };
    }
    case "async": {
      const { resolveAsync } = library;
      if (resolveAsync === undefined) {
        return undefined;
      }
      return () => {
        const plan = library.plan(workload.graph, { style: "factory" });
        const keys = workload.entries.map((id) => library.key(plan, id));
        const container = library.create(plan, workload.graph);
        return async () => {
          const out: Array<Instance> = [];
          for (const key of keys) {
            out.push(await resolveAsync(container, key));
          }
          return out;
        };
      };
    }
    case "collection": {
      const { resolveAll } = library;
      if (resolveAll === undefined) {
        return undefined;
      }
      return () => {
        const plan = library.plan(workload.graph, { style: "factory" });
        const key = library.key(plan, workload.token);
        if (workload.cold) {
          return () => resolveAll(library.create(plan, workload.graph), key);
        }
        const container = library.create(plan, workload.graph);
        return () => resolveAll(container, key);
      };
    }
    case "teardown": {
      const { dispose } = library;
      if (dispose === undefined) {
        return undefined;
      }
      return () => {
        let tornDown: Array<Instance> = [];
        const plan = library.plan(workload.graph, {
          style: "factory",
          onTeardown: (torn) => {
            tornDown.push(torn);
          },
        });
        const keys = workload.graph.map((node) => library.key(plan, node.id));
        return () => {
          tornDown = [];
          const container = library.create(plan, workload.graph);
          resolveEach(library, container, keys);
          const ended = dispose(container);
          return ended === undefined ? tornDown : ended.then(() => tornDown);
        };
      };
    }
    case "optional": {
      const { resolveOptional } = library;
      if (resolveOptional === undefined) {
        return undefined;
      }
      return () => {
        const plan = library.plan(workload.graph, { style: "factory" });
        const key = library.key(plan, workload.id);
        const container = library.create(plan, workload.graph);
        return () => {
          const found = resolveOptional(container, key);
          return found === undefined ? [] : [found];
        };
      };
    }
    case "select": {
      const { select } = library;
      if (select === undefined) {
        return undefined;
      }
      return () => {
        const plan = library.plan(workload.graph, { style: "factory" });
        const resolve = select(library.create(plan, workload.graph), plan, workload.token, workload.selector);
        return () => [resolve()];
      };
    }
    case "activation": {
      const { activate } = library;
      if (activate === undefined) {
        return undefined;
      }
      return () => {
        const plan = library.plan(workload.graph, { style: "factory" });
        const keys = workload.entries.map((id) => library.key(plan, id));
        const container = library.create(plan, workload.graph);
        let activated: Array<Instance> = [];
        for (const key of new Set(keys)) {
          activate(container, key, (built) => {
            activated.push(built);
          });
        }
        return () => {
          activated = [];
          resolveEach(library, container, keys);
          return activated;
        };
      };
    }
    case "throws":
      return () => {
        const plan = library.plan(workload.graph, { style: "factory" });
        const key = library.key(plan, workload.id);
        const container = library.create(plan, workload.graph);
        return () => {
          try {
            library.resolve(container, key);
            return "resolved";
          } catch (error) {
            if (error instanceof RangeError) {
              return OVERFLOWED;
            }
            return error instanceof TypeError || error instanceof ReferenceError ? BROKE : THREW;
          }
        };
      };
  }
}

/**
 * The ids of nodes every call of `workload` must build afresh, so an instance of one returned by an earlier call fails
 * it: every non-constant node where each call builds a new container, else the transient ones and those a request's
 * child owns — its scoped nodes and the non-constant nodes registered in it.
 *
 * @remarks A constant's value is the same object in every container by design, so it is never one of them.
 *
 * @since 0.11.4
 */
export function freshIds(workload: Workload): ReadonlySet<string> {
  if (workload.kind === "throws") {
    return new Set();
  }
  const cold =
    workload.kind === "teardown" || ((workload.kind === "resolve" || workload.kind === "collection") && workload.cold);
  const childIds = new Set(workload.kind === "request" ? workload.request.map((node) => node.id) : []);
  const graph = workload.kind === "request" ? [...workload.graph, ...workload.request] : workload.graph;
  return new Set(
    graph
      .filter(
        (node) =>
          node.lifetime !== "constant" &&
          (cold || node.lifetime === "transient" || node.lifetime === "scoped" || childIds.has(node.id)),
      )
      .map((node) => node.id),
  );
}

/**
 * Reduces one call's output to the string every library must produce for `workload`.
 *
 * @since 0.11.4
 */
export function digestFor(workload: Workload): (output: unknown) => string {
  switch (workload.kind) {
    case "teardown":
      return (output) => teardownDigest(output as ReadonlyArray<Instance>);
    case "throws":
      return (output) => String(output);
    default:
      return (output) => instancesDigest(output as ReadonlyArray<Instance>);
  }
}

/**
 * The digest one call of `workload` must produce, worked out from its graph alone.
 *
 * @since 0.11.4
 */
export function expectedDigest(workload: Workload): string {
  switch (workload.kind) {
    case "resolve":
    case "async":
    case "activation": {
      const model = new GraphModel(workload.graph);
      return instancesDigest(workload.entries.map((id) => model.resolve(id)));
    }
    case "request": {
      const model = new GraphModel(workload.graph);
      const out: Array<Instance> = [];
      for (let request = 0; request < workload.requests; request += 1) {
        model.enterChild(workload.request);
        out.push(...workload.entries.map((id) => model.resolve(id)));
      }
      return instancesDigest(out);
    }
    case "collection":
      return instancesDigest(new GraphModel(workload.graph).resolveAll(workload.token));
    case "optional": {
      const known = workload.graph.some((node) => node.id === workload.id);
      return instancesDigest(known ? [new GraphModel(workload.graph).resolve(workload.id)] : []);
    }
    case "select": {
      const { selector } = workload;
      const chosen = workload.graph.find(
        (node) =>
          node.token === workload.token &&
          ("name" in selector ? node.name === selector.name : node.tag === selector.tag),
      );
      if (chosen === undefined) {
        throw new Error(`No registration on "${workload.token}" matches the selector`);
      }
      return instancesDigest([new GraphModel(workload.graph).resolve(chosen.id)]);
    }
    case "teardown": {
      const model = new GraphModel(workload.graph);
      return teardownDigest(
        workload.graph.filter((node) => node.lifetime === "singleton").map((node) => model.resolve(node.id)),
      );
    }
    case "throws":
      return THREW;
  }
}
