/** Graphs no container can build: a cycle of three singletons. */
import type { Graph } from "#graph";

/**
 * `Cycle0` needs `Cycle1`, which needs `Cycle2`, which needs `Cycle0` again.
 *
 * @since 0.11.4
 */
export const cycle: Graph = [
  { id: "Cycle0", lifetime: "singleton", deps: ["Cycle1"] },
  { id: "Cycle1", lifetime: "singleton", deps: ["Cycle2"] },
  { id: "Cycle2", lifetime: "singleton", deps: ["Cycle0"] },
];
