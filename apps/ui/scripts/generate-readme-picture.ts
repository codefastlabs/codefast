/**
 * Draws the picture in the README of `@codefast/ui`: the card that its example builds, in light and in dark.
 *
 * The card is taken from the first tutorial in the site's build. Run it after a change to how the card looks:
 * `pnpm --filter @apps/ui generate:picture`.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";

import { chromium } from "playwright-core";

const SITE = path.resolve(import.meta.dirname, "../.vercel/output/static");
const PICTURE = path.resolve(import.meta.dirname, "../../../packages/ui/docs/settings-card.png");

execFileSync("turbo", ["run", "build", "--filter=@apps/ui", "--output-logs=errors-only"], { stdio: "inherit" });

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ deviceScaleFactor: 2 });

// The build has drawn the page whole. Its scripts would only ask a server where the visitor is.
await page.route("**", (route) =>
  route.request().resourceType() === "script"
    ? route.abort()
    : route.fulfill({ path: path.join(SITE, new URL(route.request().url()).pathname) }),
);
await page.goto("http://localhost/guides/tutorials/build-your-first-screen/index.html");
await page.locator('[data-slot="card"]').evaluate((card) => {
  document.body.replaceChildren(card);
  document.body.style.cssText = "min-height: 0; padding: 40px; width: max-content";
});

const halves: Array<string> = [];

for (const scheme of ["light", "dark"]) {
  await page.evaluate((name) => {
    document.documentElement.className = name;
    document.documentElement.style.colorScheme = name;
  }, scheme);

  const half = await page.locator("body").screenshot({ animations: "disabled" });

  halves.push(`<img src="data:image/png;base64,${half.toString("base64")}" style="zoom: 0.5">`);
}

await page.setContent(
  `<main style="border: 1px solid #d4d4d8; border-radius: 12px; display: flex; overflow: hidden; width: max-content">${halves.join("")}</main>`,
);
await page.locator("main").screenshot({ omitBackground: true, path: PICTURE });
await browser.close();
