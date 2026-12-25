// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { docsApi } from "@internal/docs-api/vite-plugin";

import { writeSiteOutput } from "#node/site-output";
import { siteFacts } from "#node/site-sources";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const packageDir = path.join(repoRoot, "packages/ui");
const docsDir = path.join(packageDir, "docs");

function writePage(outputDir: string, slug: string, body: string): void {
  const file = path.join(outputDir, slug, "index.html");

  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `<!doctype html><html lang="en"><head><title>t</title></head><body>${body}</body></html>`);
}

describe("writeSiteOutput", () => {
  let outputDir: string;

  beforeEach(() => {
    outputDir = mkdtempSync(path.join(tmpdir(), "docs-shell-site-output-"));
  });

  afterEach(() => {
    rmSync(outputDir, { force: true, recursive: true });
  });

  it(
    "writes the Markdown twins, llms.txt, the sitemap, robots.txt and the search index",
    { timeout: 30_000 },
    async () => {
      writePage(outputDir, "", `<article data-pagefind-body><h1>@codefast/ui</h1><p>Components.</p></article>`);
      writePage(
        outputDir,
        "guides/how-to/confirm-a-destructive-action",
        `<article data-pagefind-body><h1>Confirm a destructive action</h1><p>Alert dialog.</p></article>`,
      );

      const reference = docsApi({ fromSource: true, outline: path.join(docsDir, "api.json"), packageDir, repoRoot });
      const report = await writeSiteOutput({
        apiPages: await reference.api.pages(),
        docsDir,
        facts: siteFacts(docsDir),
        outputDir,
        paths: ["/", "/guides/how-to/confirm-a-destructive-action"],
        siteUrl: "https://ui.codefastlabs.com/",
      });

      expect(report.searchRecords).toBe(2);
      expect(readFileSync(path.join(outputDir, "index.md"), "utf8")).toMatch(/^# \d+ components on Radix/);
      expect(readFileSync(path.join(outputDir, "guides/how-to/confirm-a-destructive-action.md"), "utf8")).toMatch(
        /^# Confirm a destructive action\n/,
      );
      // A component page's twin has the props table its page draws.
      expect(readFileSync(path.join(outputDir, "components/layout/accordion.md"), "utf8")).toMatch(
        /\n\| `type` \(required\) +\| `"multiple" \\\| "single"` +\| — +\| Whether one section can be open/,
      );
      expect(readFileSync(path.join(outputDir, "llms.txt"), "utf8")).toContain(
        "(https://ui.codefastlabs.com/guides/how-to/confirm-a-destructive-action.md)",
      );

      const sitemap = readFileSync(path.join(outputDir, "sitemap.xml"), "utf8");

      expect(sitemap).toContain("<loc>https://ui.codefastlabs.com</loc>");
      expect(sitemap).toContain("<loc>https://ui.codefastlabs.com/guides/how-to/confirm-a-destructive-action</loc>");
      expect(readFileSync(path.join(outputDir, "robots.txt"), "utf8")).toContain(
        "Sitemap: https://ui.codefastlabs.com/sitemap.xml",
      );
      expect(existsSync(path.join(outputDir, "pagefind/pagefind-entry.json"))).toBe(true);
    },
  );
});
