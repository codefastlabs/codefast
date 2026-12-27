/**
 * Draws the brand files people take away: the lockups and the app icon the brand page offers, and the banner of the
 * repository's README. A site draws its own icons and link preview when it builds.
 *
 * Run it after a change to how the shell draws them: `pnpm --filter @apps/hub generate:brand`.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";

import { appIconPng, lockupPng, readmeBannerPng } from "@internal/docs-shell/node/brand-pictures";

const publicDir = path.resolve(import.meta.dirname, "../public");

for (const layout of ["horizontal", "stacked"] as const) {
  writeFileSync(path.join(publicDir, `brand/lockup-${layout}.png`), lockupPng(layout, "light"));
  writeFileSync(path.join(publicDir, `brand/lockup-${layout}-dark.png`), lockupPng(layout, "dark"));
}

writeFileSync(path.join(publicDir, "brand/readme-banner.png"), readmeBannerPng());
writeFileSync(path.join(publicDir, "icon-512.png"), appIconPng(512));
