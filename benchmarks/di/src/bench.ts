/** The suite's bench script: `@codefast/di` against the other containers, each in its own child process. */
import { fileURLToPath } from "node:url";

import { runSuiteMain } from "@internal/bench";

import { scenarios } from "#scenarios";

/** A competitor whose name is its npm package and whose child entry is `src/libraries/<name>.ts`. */
function competitor(name: string): { name: string; packageName: string; entry: string } {
  return { name, packageName: name, entry: `src/libraries/${name}.ts` };
}

await runSuiteMain({
  title: "@codefast/di vs inversify · tsyringe · awilix · brandi · ditox · injection-js",
  directory: fileURLToPath(new URL("..", import.meta.url)),
  scenarios,
  subject: { name: "@codefast/di", packageName: "@codefast/di", entry: "src/libraries/codefast.ts" },
  subjectPackage: { name: "@codefast/di", directory: "../../packages/di" },
  competitors: ["inversify", "tsyringe", "awilix", "brandi", "ditox", "injection-js"].map(competitor),
});
