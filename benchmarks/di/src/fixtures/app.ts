/**
 * The forty services an application registers at startup: infrastructure, repositories and services as singletons,
 * and the request handlers transient.
 */
import type { Graph, Node } from "#graph";

const REPOSITORY_COUNT = 12;
const SERVICE_COUNT = 16;
const HANDLER_COUNT = 8;

const repository = (index: number): string => `Repository${String(index % REPOSITORY_COUNT)}`;
const service = (index: number): string => `Service${String(index)}`;

function appGraph(): Array<Node> {
  const nodes: Array<Node> = [
    { id: "Logger", lifetime: "singleton", deps: [] },
    { id: "Config", lifetime: "singleton", deps: [] },
    { id: "DbPool", lifetime: "singleton", deps: ["Logger", "Config"] },
    { id: "Cache", lifetime: "singleton", deps: ["Logger", "Config"] },
  ];
  for (let index = 0; index < REPOSITORY_COUNT; index += 1) {
    nodes.push({ id: repository(index), lifetime: "singleton", deps: ["DbPool", "Cache", "Logger"] });
  }
  for (let index = 0; index < SERVICE_COUNT; index += 1) {
    // Every fourth service also composes the one before it, so the graph is deeper than three layers.
    const composed = index % 4 === 3 ? [service(index - 1)] : [];
    nodes.push({
      id: service(index),
      lifetime: "singleton",
      deps: [repository(index), repository(index + 5), "Logger", ...composed],
    });
  }
  for (let index = 0; index < HANDLER_COUNT; index += 1) {
    nodes.push({
      id: `Handler${String(index)}`,
      lifetime: "transient",
      deps: [service(2 * index), service(2 * index + 1), "Logger"],
    });
  }
  return nodes;
}

/**
 * @since 0.11.4
 */
export const graph: Graph = appGraph();

/**
 * @since 0.11.4
 */
export const handlers: ReadonlyArray<string> = graph
  .filter((node) => node.lifetime === "transient")
  .map((node) => node.id);
