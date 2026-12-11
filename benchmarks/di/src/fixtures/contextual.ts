/** One token answered by a different registration for each parent that depends on it. */
import type { Graph } from "#graph";

/**
 * Two services each handed the `Logger` registered for it alone, under an application that holds both.
 *
 * @since 0.11.4
 */
export const parents: Graph = [
  { id: "HttpLogger", lifetime: "transient", deps: [], token: "Logger", parent: "Http" },
  { id: "JobsLogger", lifetime: "transient", deps: [], token: "Logger", parent: "Jobs" },
  { id: "Http", lifetime: "transient", deps: ["HttpLogger"] },
  { id: "Jobs", lifetime: "transient", deps: ["JobsLogger"] },
  { id: "App", lifetime: "transient", deps: ["Http", "Jobs"] },
];
