/**
 * A small back end: a logger every service shares, shared infrastructure, two repositories, two services on them, and
 * a controller built per request on top.
 */
import type { Graph } from "#graph";

/**
 * @since 0.11.4
 */
export const graph: Graph = [
  { id: "Logger", lifetime: "singleton", deps: [] },
  { id: "Config", lifetime: "singleton", deps: [] },
  { id: "Metrics", lifetime: "singleton", deps: ["Logger"] },
  { id: "Cache", lifetime: "singleton", deps: ["Logger", "Config"] },
  { id: "HttpClient", lifetime: "singleton", deps: ["Logger", "Config"] },
  { id: "UserRepository", lifetime: "singleton", deps: ["HttpClient", "Cache", "Logger"] },
  { id: "OrderRepository", lifetime: "singleton", deps: ["HttpClient", "Cache", "Logger"] },
  { id: "UserService", lifetime: "singleton", deps: ["UserRepository", "Metrics", "Logger"] },
  { id: "OrderService", lifetime: "singleton", deps: ["OrderRepository", "UserService", "Metrics", "Logger"] },
  { id: "ApiController", lifetime: "transient", deps: ["OrderService", "UserService", "Logger"] },
];

/**
 * @since 0.11.4
 */
export const root = "ApiController";
