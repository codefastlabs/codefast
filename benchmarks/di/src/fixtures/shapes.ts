/** Generated graphs that scale one dimension: a chain's depth, a tree's breadth, a registry's size. */
import type { Graph, Lifetime, Node } from "#graph";

/**
 * `length` transient services, each depending on the next; `Chain0` is the head.
 *
 * @since 0.11.4
 */
export function chain(length: number): Graph {
  const nodes: Array<Node> = [];
  for (let index = length - 1; index >= 0; index -= 1) {
    nodes.push({
      id: `Chain${String(index)}`,
      lifetime: "transient",
      deps: index === length - 1 ? [] : [`Chain${String(index + 1)}`],
    });
  }
  return nodes;
}

/**
 * A transient tree with `depth` levels below its root, every inner node with `breadth` children; `Tree` is the root.
 *
 * @since 0.11.4
 */
export function tree(depth: number, breadth: number): Graph {
  const nodes: Array<Node> = [];
  const add = (id: string, level: number): void => {
    const children = level === depth ? [] : Array.from({ length: breadth }, (_, index) => `${id}.${String(index)}`);
    for (const child of children) {
      add(child, level + 1);
    }
    nodes.push({ id, lifetime: "transient", deps: children });
  };
  add("Tree", 0);
  return nodes;
}

/**
 * `count` independent services with `lifetime`, named `Service0` up.
 *
 * @since 0.11.4
 */
export function registry(count: number, lifetime: Lifetime): Graph {
  return Array.from({ length: count }, (_, index) => ({ id: `Service${String(index)}`, lifetime, deps: [] }));
}

/**
 * `count` members with `lifetime` of the collection on `token`, each depending on one shared singleton logger.
 *
 * @since 0.11.4
 */
export function collection(count: number, token: string, lifetime: Lifetime): Graph {
  return [
    { id: "Logger", lifetime: "singleton", deps: [] },
    ...Array.from({ length: count }, (_, index) => ({
      id: `${token}${String(index)}`,
      lifetime,
      deps: ["Logger"],
      token,
      many: true,
    })),
  ];
}
