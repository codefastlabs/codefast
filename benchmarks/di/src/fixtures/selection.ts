/** Graphs whose registrations share one token, told apart by a name or by a value of the `env` tag. */
import type { Graph } from "#graph";

/**
 * Three stores on `Store`, each registered with its own name.
 *
 * @since 0.11.4
 */
export const named: Graph = ["Memory", "Redis", "Postgres"].map((name) => ({
  id: `Store${name}`,
  lifetime: "constant",
  deps: [],
  token: "Store",
  name,
}));

/**
 * Four configurations on `Settings`, each registered with its own value of the `env` tag.
 *
 * @since 0.11.4
 */
export const tagged: Graph = ["dev", "test", "staging", "prod"].map((env) => ({
  id: `Settings.${env}`,
  lifetime: "constant",
  deps: [],
  token: "Settings",
  tag: env,
}));
