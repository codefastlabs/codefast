/**
 * A request served from a child container: application singletons in the parent, and per request a trace id, an auth
 * context and a handler registered in the child; and a session scoped to each child.
 */
import type { Graph } from "#graph";

/**
 * @since 0.11.4
 */
export const app: Graph = [
  { id: "Config", lifetime: "singleton", deps: [] },
  { id: "DbPool", lifetime: "singleton", deps: ["Config"] },
  { id: "Logger", lifetime: "singleton", deps: [] },
];

/**
 * @since 0.11.4
 */
export const request: Graph = [
  { id: "TraceId", lifetime: "constant", deps: [] },
  { id: "Auth", lifetime: "transient", deps: ["TraceId"] },
  { id: "Handler", lifetime: "transient", deps: ["DbPool", "Logger", "Auth"] },
];

/**
 * @since 0.11.4
 */
export const scoped: Graph = [
  { id: "Logger", lifetime: "singleton", deps: [] },
  { id: "Session", lifetime: "scoped", deps: ["Logger"] },
];
