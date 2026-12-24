/** Every row of the suite, declared once: what it does with which graph, and the output every library must return. */
import { defineScenarios } from "@internal/bench/scenario";

import * as app from "#fixtures/app";
import * as asyncGraphs from "#fixtures/async";
import * as contextual from "#fixtures/contextual";
import * as failure from "#fixtures/failure";
import * as micro from "#fixtures/micro";
import * as realistic from "#fixtures/realistic";
import * as request from "#fixtures/request";
import * as selection from "#fixtures/selection";
import { chain, collection, registry, tree } from "#fixtures/shapes";
import type { Instance } from "#graph";
import { everyInstance } from "#graph";
import type { Workload } from "#workload";
import { digestFor, expectedDigest, freshIds } from "#workload";

/**
 * Where a row's cost comes from: a resolve from a warm container, one that selects among registrations, building a
 * container, serving a request from a child, an asynchronous resolve, a collection, a lifecycle hook, or failing.
 */
type Group = "resolve" | "select" | "boot" | "request" | "async" | "collection" | "lifecycle" | "failure";

interface Row {
  readonly id: string;
  readonly group: Group;
  readonly description: string;
  readonly workload: Workload;
  /** Timed calls per sample, sized so one sample of the fastest library stays well above the timer's resolution. */
  readonly batch: number;
}

/** A row's entries twice, so the digest shows a transient entry built afresh and its singletons shared. */
function twice(id: string): ReadonlyArray<string> {
  return [id, id];
}

/**
 * Each row's workload, by id; the child entries build from this.
 *
 * @since 0.11.4
 */
export const ROWS: ReadonlyArray<Row> = [
  {
    id: "constant",
    group: "resolve",
    description: "A constant value",
    workload: { kind: "resolve", graph: micro.constant, style: "factory", entries: ["Config"], cold: false },
    batch: 2000,
  },
  {
    id: "singleton",
    group: "resolve",
    description: "A singleton class with one dependency, already built",
    workload: { kind: "resolve", graph: micro.singleton, style: "class", entries: ["Service"], cold: false },
    batch: 2000,
  },
  {
    id: "transient",
    group: "resolve",
    description: "A transient class with one transient dependency, twice",
    workload: { kind: "resolve", graph: micro.transient, style: "class", entries: twice("Service"), cold: false },
    batch: 500,
  },
  {
    id: "realistic-factory",
    group: "resolve",
    description: "The transient root of a ten-service graph bound as factories, twice",
    workload: {
      kind: "resolve",
      graph: realistic.graph,
      style: "factory",
      entries: twice(realistic.root),
      cold: false,
    },
    batch: 500,
  },
  {
    id: "realistic-class",
    group: "resolve",
    description: "The same root bound as constructor-injected classes, twice",
    workload: { kind: "resolve", graph: realistic.graph, style: "class", entries: twice(realistic.root), cold: false },
    batch: 500,
  },
  {
    id: "tree",
    group: "resolve",
    description: "A transient tree three levels deep and four wide, 21 services, twice",
    workload: { kind: "resolve", graph: tree(2, 4), style: "factory", entries: twice("Tree"), cold: false },
    batch: 50,
  },
  {
    id: "chain-32",
    group: "resolve",
    description: "A chain of 32 transient services, twice",
    workload: { kind: "resolve", graph: chain(32), style: "factory", entries: twice("Chain0"), cold: false },
    batch: 50,
  },
  {
    id: "chain-256",
    group: "resolve",
    description: "A chain of 256 transient services, twice",
    workload: { kind: "resolve", graph: chain(256), style: "factory", entries: twice("Chain0"), cold: false },
    batch: 10,
  },
  {
    id: "optional-hit",
    group: "select",
    description: "A registered singleton through the optional resolve, already built",
    workload: { kind: "optional", graph: micro.singleton, id: "Service" },
    batch: 2000,
  },
  {
    id: "optional-miss",
    group: "select",
    description: "A token nothing registered through the optional resolve, which returns nothing",
    workload: { kind: "optional", graph: micro.singleton, id: "Unregistered" },
    batch: 2000,
  },
  {
    id: "named",
    group: "select",
    description: "One of three constants on a token, by its name",
    workload: { kind: "select", graph: selection.named, token: "Store", selector: { name: "Redis" } },
    batch: 2000,
  },
  {
    id: "tagged",
    group: "select",
    description: "One of four constants on a token, by its value of one tag",
    workload: { kind: "select", graph: selection.tagged, token: "Settings", selector: { tag: "prod" } },
    batch: 2000,
  },
  {
    id: "constrained-parent",
    group: "select",
    description: "Two services each handed the registration on one token bound for its parent alone, twice",
    workload: { kind: "resolve", graph: contextual.parents, style: "factory", entries: twice("App"), cold: false },
    batch: 500,
  },
  {
    id: "empty-container",
    group: "boot",
    description: "Create a container with nothing registered",
    workload: { kind: "resolve", graph: [], style: "factory", entries: [], cold: true },
    batch: 500,
  },
  {
    id: "register-128",
    group: "boot",
    description: "Create a container, register 128 transient factories and resolve the last",
    workload: {
      kind: "resolve",
      graph: registry(128, "transient"),
      style: "factory",
      entries: ["Service127"],
      cold: true,
    },
    batch: 10,
  },
  {
    id: "realistic-cold",
    group: "boot",
    description: "Create a container, register the ten-service graph as factories and resolve its root once",
    workload: { kind: "resolve", graph: realistic.graph, style: "factory", entries: [realistic.root], cold: true },
    batch: 20,
  },
  {
    id: "realistic-class-cold",
    group: "boot",
    description: "The same, with the graph registered as constructor-injected classes",
    workload: { kind: "resolve", graph: realistic.graph, style: "class", entries: [realistic.root], cold: true },
    batch: 20,
  },
  {
    id: "app-boot-40",
    group: "boot",
    description: "Create a container, register a forty-service application as classes and resolve its eight handlers",
    workload: { kind: "resolve", graph: app.graph, style: "class", entries: app.handlers, cold: true },
    batch: 5,
  },
  {
    id: "empty-child",
    group: "request",
    description: "Create a child of an application container with nothing registered in it, and drop it",
    workload: { kind: "request", graph: request.app, request: [], entries: [], requests: 1, end: false },
    batch: 500,
  },
  {
    id: "request-handler",
    group: "request",
    description: "A request's child: register a trace id, an auth context and a handler, resolve the handler, drop it",
    workload: {
      kind: "request",
      graph: request.app,
      request: request.request,
      entries: ["Handler"],
      requests: 1,
      end: false,
    },
    batch: 50,
  },
  {
    id: "scoped-per-child",
    group: "request",
    description: "Two requests' children, each resolving a child-scoped session twice, then dropped",
    workload: {
      kind: "request",
      graph: request.scoped,
      request: [],
      entries: twice("Session"),
      requests: 2,
      end: false,
    },
    batch: 100,
  },
  {
    id: "async-singleton",
    group: "async",
    description: "Resolve an async singleton asynchronously, already built",
    workload: { kind: "async", graph: asyncGraphs.singleton, entries: ["Database"] },
    batch: 200,
  },
  {
    id: "async-chain-8",
    group: "async",
    description: "Resolve a chain of 8 transient async services asynchronously, twice",
    workload: { kind: "async", graph: asyncGraphs.chain(8), entries: twice("Step0") },
    batch: 50,
  },
  {
    id: "async-fan-out",
    group: "async",
    description: "Resolve a transient async service over 8 independent transient async ones asynchronously, twice",
    workload: { kind: "async", graph: asyncGraphs.fanOut(8), entries: twice("Gateway") },
    batch: 50,
  },
  {
    id: "collection-10",
    group: "collection",
    description: "Every member of a 10-member collection of transients, each built on every call",
    workload: {
      kind: "collection",
      graph: collection(10, "Handler", "transient"),
      token: "Handler",
      cold: false,
    },
    batch: 500,
  },
  {
    id: "collection-cold-10",
    group: "collection",
    description: "Create a container, register a 10-member collection of singletons and resolve every member",
    workload: {
      kind: "collection",
      graph: collection(10, "Handler", "singleton"),
      token: "Handler",
      cold: true,
    },
    batch: 20,
  },
  {
    id: "activation",
    group: "lifecycle",
    description: "A transient service with one transient dependency, twice, through an activation hook on its token",
    workload: { kind: "activation", graph: micro.transient, entries: twice("Service") },
    batch: 500,
  },
  {
    id: "teardown-100",
    group: "lifecycle",
    description: "Create a container, build 100 singletons with a teardown hook each, then end the container",
    workload: { kind: "teardown", graph: registry(100, "singleton") },
    batch: 2,
  },
  {
    id: "empty-child-end",
    group: "lifecycle",
    description: "Create an empty child of an application container and end it in the library's idiom",
    workload: { kind: "request", graph: request.app, request: [], entries: [], requests: 1, end: true },
    batch: 500,
  },
  {
    id: "request-handler-end",
    group: "lifecycle",
    description: "The request-handler request, then its child ended in the library's idiom",
    workload: {
      kind: "request",
      graph: request.app,
      request: request.request,
      entries: ["Handler"],
      requests: 1,
      end: true,
    },
    batch: 50,
  },
  {
    id: "missing",
    group: "failure",
    description: "Resolve a token nothing registered, and catch the error",
    workload: { kind: "throws", graph: micro.singleton, id: "Unregistered" },
    batch: 20,
  },
  {
    id: "circular",
    group: "failure",
    description: "Resolve a service in a cycle of three, and catch the library's own error",
    workload: { kind: "throws", graph: failure.cycle, id: "Cycle0" },
    batch: 20,
  },
];

/**
 * Fails a call when it returns an instance of a node in `fresh` that an earlier call already returned: each call must
 * build those afresh, which a per-call digest cannot see.
 */
function freshEveryCall(fresh: ReadonlySet<string>): (output: ReadonlyArray<Instance>) => void {
  const earlier = new WeakSet<Instance>();
  return (output) => {
    for (const node of everyInstance(output)) {
      if (!fresh.has(node.id)) {
        continue;
      }
      if (earlier.has(node)) {
        throw new Error(`"${node.id}" was returned by an earlier call, where each call must build it afresh`);
      }
      earlier.add(node);
    }
  };
}

/**
 * The suite's scenarios; each checks one call's output against what its graph says it must be, and a row with nodes
 * every call must build afresh checks two calls, so an instance carried from one call to the next fails it.
 *
 * @since 0.11.4
 */
export const scenarios = defineScenarios(
  ROWS.map(({ id, group, description, workload, batch }) => {
    const digest = digestFor(workload);
    const expected = expectedDigest(workload);
    const ids = freshIds(workload);
    const fresh = ids.size === 0 ? undefined : freshEveryCall(ids);
    return {
      id,
      group,
      description,
      batch,
      digest,
      checkCalls: fresh === undefined ? 1 : 2,
      check: (output: unknown) => {
        if (digest(output) !== expected) {
          throw new Error(`output differs from what the graph resolves to:\n${digest(output).slice(0, 400)}`);
        }
        fresh?.(output as ReadonlyArray<Instance>);
      },
    };
  }),
);
