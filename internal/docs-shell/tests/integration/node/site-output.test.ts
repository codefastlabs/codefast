// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import type { ApiPage } from "@internal/docs-api/model";
import { docsContent } from "@internal/docs-content/vite-plugin";

import { writeSiteOutput } from "#node/site-output";

const COMMENT = { examples: [], params: [], see: [], summary: [], throws: [] };
const SYMBOL = { comment: COMMENT, declaredIn: "dist/box.d.ts", importPath: "@fixture/box", signature: "" };

const BOX: ApiPage = {
  category: "Layout",
  description: "A box.",
  slug: "box",
  symbols: [
    { ...SYMBOL, kinds: ["function"], members: [], name: "Box" },
    {
      ...SYMBOL,
      kinds: ["interface"],
      members: [
        {
          kind: "property",
          name: "label",
          optional: false,
          readonly: false,
          signature: "",
          summary: [{ content: [{ kind: "text", text: "What the box says." }], kind: "paragraph" }],
          type: "string",
        },
      ],
      name: "BoxProps",
    },
  ],
  title: "Box",
};

// A fixture, not a package's docs: writing the files says nothing about the pages, which site-content.test.ts checks.
describe("writeSiteOutput", () => {
  let root = "";

  const write = (file: string, content: string) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), content);
  };
  const read = (file: string) => readFileSync(path.join(root, "output", file), "utf8");

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "docs-shell-site-output-"));
    write("docs/meta.json", JSON.stringify({ pages: ["guides", "box"] }));
    write("docs/index.mdx", '---\ntitle: "{{components}} components"\ndescription: The home page.\n---\n');
    write("docs/box.mdx", '---\ntitle: Box\ndescription: A box.\n---\n\n<Props pick="Box: label" />\n');
    write("docs/guides/meta.json", JSON.stringify({ pages: ["first"], title: "Guides" }));
    write("docs/guides/first.mdx", "---\ntitle: First\ndescription: Where to start.\n---\n\nStart here.\n");
  });

  afterEach(() => {
    rmSync(root, { force: true, recursive: true });
  });

  it("writes the Markdown and the llms.txt of another language under its prefix, a page left in English once", async () => {
    write("docs/vi/guides/meta.json", JSON.stringify({ title: "Hướng dẫn" }));
    write("docs/vi/guides/first.mdx", "---\ntitle: Đầu tiên\ndescription: Bắt đầu ở đâu.\n---\n\nBắt đầu ở đây.\n");
    write(
      "output/index.html",
      '<!doctype html><html lang="en"><title>t</title><h1 data-pagefind-body>Home</h1></html>',
    );

    const { api: content } = docsContent({
      apiPages: () => Promise.resolve([BOX]),
      docsDir: path.join(root, "docs"),
      facts: { components: "68" },
      languages: { vi: { facts: { components: "68" }, storedItems: [] } },
      repoRoot: root,
    });
    const report = await writeSiteOutput({
      content,
      outputDir: path.join(root, "output"),
      paths: ["/", "/guides/first", "/vi/guides/first"],
      siteUrl: "https://ui.codefastlabs.com/",
    });

    expect(report.markdownFiles).toBe(4);
    expect(read("guides/first.md")).toBe("# First\n\nWhere to start.\n\nStart here.\n");
    expect(read("vi/guides/first.md")).toBe("# Đầu tiên\n\nBắt đầu ở đâu.\n\nBắt đầu ở đây.\n");
    expect(existsSync(path.join(root, "output/vi/box.md"))).toBe(false);
    expect(read("llms.txt")).not.toContain("/vi/");
    expect(read("vi/llms.txt")).toContain("(https://ui.codefastlabs.com/vi/guides/first.md)");
    expect(read("vi/llms.txt")).toContain("(https://ui.codefastlabs.com/box.md)");
    expect(read("sitemap.xml")).toContain("<loc>https://ui.codefastlabs.com/vi/guides/first</loc>");
  });

  it(
    "writes each page's Markdown, llms.txt, the sitemap, robots.txt and the search index",
    { timeout: 30_000 },
    async () => {
      for (const [page, title] of Object.entries({ "": "Home", "guides/first/": "First" })) {
        write(
          `output/${page}index.html`,
          `<!doctype html><html lang="en"><head><title>t</title></head><body><article data-pagefind-body><h1>${title}</h1></article></body></html>`,
        );
      }

      const { api: content } = docsContent({
        apiPages: () => Promise.resolve([BOX]),
        docsDir: path.join(root, "docs"),
        facts: { components: "68" },
        repoRoot: root,
      });
      const report = await writeSiteOutput({
        content,
        outputDir: path.join(root, "output"),
        paths: ["/", "/guides/first"],
        siteUrl: "https://ui.codefastlabs.com/",
      });

      expect(report).toEqual({ markdownFiles: 3, searchRecords: 2 });
      expect(read("index.md")).toBe("# 68 components\n\nThe home page.\n");
      expect(read("guides/first.md")).toBe("# First\n\nWhere to start.\n\nStart here.\n");
      // A component page's Markdown has the props table its page draws.
      expect(read("box.md")).toMatch(/\n\| `label` \(required\) \| `string` \| What the box says\. \|\n/);
      expect(read("llms.txt")).toContain("(https://ui.codefastlabs.com/guides/first.md)");
      expect(read("sitemap.xml")).toContain("<loc>https://ui.codefastlabs.com</loc>");
      expect(read("sitemap.xml")).toContain("<loc>https://ui.codefastlabs.com/guides/first</loc>");
      expect(read("robots.txt")).toContain("Sitemap: https://ui.codefastlabs.com/sitemap.xml");
      expect(existsSync(path.join(root, "output/pagefind/pagefind-entry.json"))).toBe(true);
    },
  );
});
