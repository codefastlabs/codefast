import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { VFile } from "vfile";

import { collectDocs } from "#collect";
import { remarkFacts } from "#facts";
import { remarkDocsGuard } from "#guard";
import { buildLlmsTxt, pageToMarkdown } from "#markdown";
import { markdownPath } from "#paths";
import { buildSearchRecords } from "#search";

const docsDir = fileURLToPath(new URL("../../../../packages/ui/docs", import.meta.url));
const demosDir = `${docsDir}/demos`;
// What the ui site computes from docs/api.json and src/css/themes/; the values only need to be filled in.
const facts = { components: "68", palettes: "22" };

describe("packages/ui/docs", () => {
  const collection = collectDocs({ docsDir, facts });

  it("fills the home page's facts into its title and description", () => {
    expect(collection.pages[0]?.frontmatter.title).toBe("68 components on Radix and Tailwind CSS 4.");
    expect(collection.pages[0]?.frontmatter.description).toContain("Pick one of 22 palettes");
  });

  it("fails a page that names a fact the site does not compute", () => {
    expect(() => collectDocs({ docsDir })).toThrow(/No fact "components"/);
  });

  it("builds the nav tree from meta.json, home page first", () => {
    expect(collection.pages.map((page) => page.url)).toEqual(["/", "/guides/how-to/confirm-a-destructive-action"]);
    expect(collection.tree).toEqual([
      {
        children: [
          {
            children: [
              {
                title: "Confirm a destructive action",
                type: "page",
                url: "/guides/how-to/confirm-a-destructive-action",
              },
            ],
            name: "how-to",
            title: "How-to guides",
            type: "folder",
            url: undefined,
          },
        ],
        name: "guides",
        title: "Guides",
        type: "folder",
        url: undefined,
      },
    ]);
    expect([...collection.demoNames].toSorted()).toEqual(["confirm-delete-demo", "specimen"]);
  });

  it("passes the guard on every page", async () => {
    for (const page of collection.pages) {
      const processor = unified()
        .use(remarkParse)
        .use(remarkFrontmatter)
        .use(remarkGfm)
        .use(remarkMdx)
        .use(remarkFacts, { facts })
        .use(remarkDocsGuard, {
          demoNames: collection.demoNames,
          // The site serves the API overview and the component gallery from docs/api.json, beside these pages.
          pageUrls: new Set([...collection.pages.map((page) => page.url), "/api", "/components"]),
        });
      const file = new VFile({ path: page.file, value: readFileSync(page.file, "utf8") });

      await expect(processor.run(processor.parse(file), file)).resolves.toBeDefined();
    }
  });

  it("gives headings GitHub's ids and records the TOC", () => {
    const page = collection.pages.find((candidate) => candidate.slug.endsWith("confirm-a-destructive-action"));

    expect(page?.toc.map((entry) => entry.id)).toEqual([
      "build-the-dialog",
      "wrap-the-trigger",
      "say-what-is-lost",
      "make-keeping-it-the-easy-choice",
      "the-whole-demo",
    ]);
    expect(page?.section).toEqual(["Guides", "How-to guides"]);
  });

  it("serializes a page as plain GFM with each demo's source", () => {
    const page = collection.pages[1];
    const markdown = page ? pageToMarkdown(page, { demosDir }) : "";

    expect(markdown).toMatch(/^# Confirm a destructive action\n/);
    expect(markdown).toContain("> [!WARNING]");
    expect(markdown).toContain("```tsx\nimport {\n  AlertDialog,");
    expect(markdown.replaceAll(/```[\s\S]*?```/g, "")).not.toMatch(/<[A-Z]\w+/);
    expect(markdown).not.toContain("---\ntitle:");
  });

  it("serializes the home page's actions, install command and reference link", () => {
    const page = collection.pages[0];
    const markdown = page ? pageToMarkdown(page, { demosDir, facts }) : "";

    expect(markdown).toMatch(/^# 68 components on Radix and Tailwind CSS 4\.\n/);
    expect(markdown).toContain("```bash\npnpm add @codefast/ui\n```");
    expect(markdown).toContain("[Browse components](/components)");
    expect(markdown).toContain("Every rendered element carries a `data-slot`");
    expect(markdown).toContain("[API reference](/api) — ");
    expect(markdown.replaceAll(/```[\s\S]*?```/g, "")).not.toMatch(/<[A-Z]\w+/);
  });

  it("lists every page in llms.txt and the search metadata", () => {
    const llms = buildLlmsTxt({
      description: "UI components.",
      pages: collection.pages,
      siteUrl: "https://ui.codefastlabs.com",
      title: "@codefast/ui",
    });

    expect(llms).toContain(`(https://ui.codefastlabs.com${markdownPath("")})`);
    expect(llms).toContain("(https://ui.codefastlabs.com/guides/how-to/confirm-a-destructive-action.md)");
    expect(buildSearchRecords(collection.pages)[1]).toMatchObject({
      section: "Guides / How-to guides",
      title: "Confirm a destructive action",
    });
  });
});
