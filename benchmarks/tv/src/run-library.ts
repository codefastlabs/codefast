/** The child body every library's entry runs: build each row the library can express, then hand them to the child. */
import { runChild } from "@internal/bench/child";
import type { Builder } from "@internal/bench/scenario";

import type { VariantLibrary } from "#library";
import { ROWS, scenarios } from "#scenarios";
import { builderFor } from "#workload";

/**
 * Runs every row `library` can express in this child process; a library's entry calls this once.
 *
 * @since 0.11.2
 */
export async function runLibrary(library: VariantLibrary): Promise<void> {
  const implementations: Record<string, Builder<Array<string>>> = {};
  for (const row of ROWS) {
    const builder = builderFor(library, row.workload, row.merge);
    if (builder !== undefined) {
      implementations[row.id] = builder;
    }
  }
  await runChild(scenarios, implementations);
}
