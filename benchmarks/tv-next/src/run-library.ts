/** The body every library's child entry shares: build each row the library can express, then hand them to the child. */
import { runChild } from "@internal/bench/child";
import type { Builder } from "@internal/bench/scenario";

import type { VariantLibrary } from "#library";
import { builderFor } from "#library";
import { ROWS, scenarios } from "#scenarios";

/** Runs the suite's rows on `library` in this child process. */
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
