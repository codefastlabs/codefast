/** The smallest graphs: one constant, a singleton with one dependency, and a transient with one transient dependency. */
import type { Graph } from "#graph";

/**
 * @since 0.11.4
 */
export const constant: Graph = [{ id: "Config", lifetime: "constant", deps: [] }];

/**
 * @since 0.11.4
 */
export const singleton: Graph = [
  { id: "Logger", lifetime: "singleton", deps: [] },
  { id: "Service", lifetime: "singleton", deps: ["Logger"] },
];

/**
 * @since 0.11.4
 */
export const transient: Graph = [
  { id: "Logger", lifetime: "transient", deps: [] },
  { id: "Service", lifetime: "transient", deps: ["Logger"] },
];
