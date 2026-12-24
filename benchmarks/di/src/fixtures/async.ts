/**
 * Services built by async factories: one singleton, a transient chain each awaiting the next, and a fan-out awaiting
 * independent leaves.
 */
import type { Graph, Node } from "#graph";

/**
 * @since 0.11.4
 */
export const singleton: Graph = [
  { id: "Config", lifetime: "singleton", deps: [] },
  { id: "Database", lifetime: "singleton", deps: ["Config"], async: true },
];

/**
 * `length` transient async services, each awaiting the next; `Step0` is the head.
 *
 * @since 0.11.4
 */
export function chain(length: number): Graph {
  const nodes: Array<Node> = [];
  for (let index = length - 1; index >= 0; index -= 1) {
    nodes.push({
      id: `Step${String(index)}`,
      lifetime: "transient",
      deps: index === length - 1 ? [] : [`Step${String(index + 1)}`],
      async: true,
    });
  }
  return nodes;
}

/**
 * A transient async `Gateway` over `width` independent transient async leaves, which nothing orders.
 *
 * @since 0.11.4
 */
export function fanOut(width: number): Graph {
  const leaves: Array<Node> = Array.from({ length: width }, (_, index) => ({
    id: `Leaf${String(index)}`,
    lifetime: "transient",
    deps: [],
    async: true,
  }));
  return [...leaves, { id: "Gateway", lifetime: "transient", deps: leaves.map((leaf) => leaf.id), async: true }];
}
