/** The child body every library's entry runs: build each row the library can express, then hand them to the child. */
import { runChild } from "@internal/bench/child";
import type { Builder } from "@internal/bench/scenario";

import type { DiLibrary } from "#library";
import { ROWS, scenarios } from "#scenarios";
import { builderFor } from "#workload";

/**
 * Runs every row `library` can express in this child process; a library's entry calls this once.
 *
 * @since 0.11.4
 */
export async function runLibrary<Plan, Container, Key>(library: DiLibrary<Plan, Container, Key>): Promise<void> {
  const implementations: Record<string, Builder> = {};
  for (const row of ROWS) {
    const builder = builderFor(library, row.workload);
    if (builder !== undefined) {
      implementations[row.id] = builder;
    }
  }
  await runChild(scenarios, implementations);
}
