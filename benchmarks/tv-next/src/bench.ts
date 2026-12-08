/** The suite's bench script: `@codefast/tv` against `tailwind-variants` and `class-variance-authority`. */
import { fileURLToPath } from "node:url";

import { runSuiteMain } from "@internal/bench";

import { scenarios } from "#scenarios";

const tsx = ["--import", "tsx/esm"];

await runSuiteMain({
  title: "@codefast/tv vs tailwind-variants · class-variance-authority",
  directory: fileURLToPath(new URL("..", import.meta.url)),
  scenarios,
  subject: { name: "@codefast/tv", packageName: "@codefast/tv", entry: "src/codefast.ts", execArgv: tsx },
  subjectPackage: { name: "@codefast/tv", directory: "../../packages/tv" },
  competitors: [
    { name: "tailwind-variants", packageName: "tailwind-variants", entry: "src/tailwind-variants.ts", execArgv: tsx },
    {
      name: "class-variance-authority",
      packageName: "class-variance-authority",
      entry: "src/class-variance-authority.ts",
      execArgv: tsx,
    },
  ],
});
