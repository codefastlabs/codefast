/** Services built by async factories: one singleton, and a transient chain each awaiting the next. */
import type { Graph, Node } from "#graph";

export const singleton: Graph = [
  { id: "Config", lifetime: "singleton", deps: [] },
  { id: "Database", lifetime: "singleton", deps: ["Config"], async: true },
];

/** `length` transient async services, each awaiting the next; `Step0` is the head. */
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
