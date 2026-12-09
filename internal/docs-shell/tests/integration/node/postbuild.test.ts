// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { postbuild } from "#node/postbuild";

const docsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../packages/ui/docs");

function writePage(outputDir: string, slug: string, body: string): void {
  const file = path.join(outputDir, slug, "index.html");

  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `<!doctype html><html lang="en"><head><title>t</title></head><body>${body}</body></html>`);
}

describe("postbuild", () => {
  let outputDir: string;

  beforeEach(() => {
    outputDir = mkdtempSync(path.join(tmpdir(), "docs-shell-postbuild-"));
  });

  afterEach(() => {
    rmSync(outputDir, { force: true, recursive: true });
  });

  it("fails when an authored page was not prerendered as a docs page", async () => {
    writePage(outputDir, "", `<article data-page-slug="" data-pagefind-body><h1>Home</h1></article>`);
    writePage(outputDir, "guides/how-to/confirm-a-destructive-action", "<h1>No page at this address</h1>");

    await expect(postbuild({ docsDir, outputDir, siteUrl: "https://ui.codefastlabs.com" })).rejects.toThrow(
      /guides\/how-to\/confirm-a-destructive-action/,
    );
  });

  it("fails when a page's HTML is another page's docs article", async () => {
    writePage(outputDir, "", `<article data-page-slug="" data-pagefind-body><h1>Home</h1></article>`);
    writePage(
      outputDir,
      "guides/how-to/confirm-a-destructive-action",
      `<article data-page-slug="" data-pagefind-body><h1>Home</h1></article>`,
    );

    await expect(postbuild({ docsDir, outputDir, siteUrl: "https://ui.codefastlabs.com" })).rejects.toThrow(
      /guides\/how-to\/confirm-a-destructive-action/,
    );
  });

  it(
    "writes the Markdown twins, llms.txt, the sitemap, robots.txt and the search index",
    { timeout: 30_000 },
    async () => {
      writePage(
        outputDir,
        "",
        `<article data-page-slug="" data-pagefind-body><h1>@codefast/ui</h1><p>Components.</p></article>`,
      );
      writePage(
        outputDir,
        "guides/how-to/confirm-a-destructive-action",
        `<article data-page-slug="guides/how-to/confirm-a-destructive-action" data-pagefind-body><h1>Confirm a destructive action</h1><p>Alert dialog.</p></article>`,
      );

      const report = await postbuild({ docsDir, outputDir, siteUrl: "https://ui.codefastlabs.com/" });

      expect(report).toEqual({ markdownFiles: 2, pages: 2, searchRecords: 2 });
      expect(readFileSync(path.join(outputDir, "guides/how-to/confirm-a-destructive-action.md"), "utf8")).toMatch(
        /^# Confirm a destructive action\n/,
      );
      expect(readFileSync(path.join(outputDir, "llms.txt"), "utf8")).toContain(
        "(https://ui.codefastlabs.com/guides/how-to/confirm-a-destructive-action.md)",
      );
      expect(readFileSync(path.join(outputDir, "sitemap.xml"), "utf8")).toContain(
        "<loc>https://ui.codefastlabs.com/guides/how-to/confirm-a-destructive-action</loc>",
      );
      expect(readFileSync(path.join(outputDir, "robots.txt"), "utf8")).toContain(
        "Sitemap: https://ui.codefastlabs.com/sitemap.xml",
      );
      expect(existsSync(path.join(outputDir, "pagefind/pagefind-entry.json"))).toBe(true);
    },
  );
});
