/**
 * Draws the files of the logo that the hub serves for others to use, and the banner of the repository's README. A site
 * draws its own icons and link preview when it builds.
 *
 * Run it after a change to how the shell draws them: `pnpm --filter @apps/hub generate:brand`.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";

import { brandFiles } from "@internal/docs-shell/node/brand-pictures";

const publicDir = path.resolve(import.meta.dirname, "../public");

for (const [name, content] of brandFiles()) {
  writeFileSync(path.join(publicDir, name), content);
}
