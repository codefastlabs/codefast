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

const outline = JSON.parse(readFileSync(`${docsDir}/api.json`, "utf8")) as {
  categories: Array<{ pages: Array<{ slug: string }>; title: string }>;
};
const componentCategories = outline.categories.filter((category) => category.title !== "Building blocks");
const generatedUrls = [
  "/api",
  ...outline.categories.flatMap((category) => category.pages.map((page) => `/api/${page.slug}`)),
  "/components",
  ...componentCategories.map((category) => `/components/${category.title.toLowerCase()}`),
];

describe("packages/ui/docs", () => {
  const collection = collectDocs({ docsDir, facts });
  // The site serves the API pages and the component gallery from docs/api.json, beside these pages.
  const pageUrls = new Set([...collection.pages.map((page) => page.url), ...generatedUrls]);

  it("fills the home page's facts into its title and description", () => {
    expect(collection.pages[0]?.frontmatter.title).toBe("68 components on Radix and Tailwind CSS 4.");
    expect(collection.pages[0]?.frontmatter.description).toContain("Pick one of 22 palettes");
  });

  it("builds the nav tree from meta.json, home page first, then the guides and the components", () => {
    const urls = collection.pages.map((page) => page.url);
    const components = componentCategories;

    const guides = [
      "/guides/tutorials/build-your-first-screen",
      "/guides/how-to/make-it-look-like-your-product",
      "/guides/how-to/add-light-and-dark-mode",
      "/guides/how-to/restyle-one-component",
      "/guides/how-to/find-out-why-the-styles-are-missing",
      "/guides/how-to/build-a-form-that-validates",
      "/guides/how-to/build-a-data-table",
      "/guides/how-to/use-your-routers-links",
      "/guides/how-to/lay-out-an-app-with-a-sidebar",
      "/guides/how-to/confirm-a-destructive-action",
      "/guides/how-to/support-right-to-left-languages",
      "/guides/how-to/move-from-shadcn-ui",
      "/guides/explanation/choose-an-overlay",
      "/guides/explanation/tell-the-user-what-happened",
      "/guides/explanation/what-accessibility-leaves-to-you",
    ];

    expect(urls.slice(0, 2 + guides.length)).toEqual(["/", "/guides", ...guides]);
    expect(urls.slice(2 + guides.length)).toEqual(
      components.flatMap((category) =>
        category.pages.map((page) => `/components/${category.title.toLowerCase()}/${page.slug}`),
      ),
    );
    expect(collection.tree.map((node) => (node.type === "folder" ? [node.name, node.url] : node.url))).toEqual([
      ["guides", "/guides"],
      ["components", undefined],
    ]);
    expect([...collection.demoNames]).toEqual(
      expect.arrayContaining([
        "confirm-delete-demo",
        "specimen",
        ...components.flatMap((c) => c.pages.map((page) => `${page.slug}-demo`)),
      ]),
    );
  });

  // One test per page: the timeout then bounds a page, however many the package gains.
  it.each(collection.pages)("passes the guard on $sourcePath", async (page) => {
    const processor = unified()
      .use(remarkParse)
      .use(remarkFrontmatter)
      .use(remarkGfm)
      .use(remarkMdx)
      .use(remarkFacts, { facts })
      .use(remarkDocsGuard, { demoNames: collection.demoNames, pageUrls });
    const file = new VFile({ path: page.file, value: readFileSync(page.file, "utf8") });

    await expect(processor.run(processor.parse(file), file)).resolves.toBeDefined();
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
    const page = collection.pages.find((candidate) => candidate.slug.endsWith("confirm-a-destructive-action"));
    const markdown = page ? pageToMarkdown(page, { demosDir }) : "";

    expect(markdown).toMatch(/^# Confirm a destructive action\n/);
    expect(markdown).toContain("> [!WARNING]");
    expect(markdown).toContain("```tsx\nimport {\n  AlertDialog,");
    expect(markdown.replaceAll(/```[\s\S]*?```/g, "")).not.toMatch(/<[A-Z]\w+/);
    expect(markdown).not.toContain("---\ntitle:");
  });

  it("serializes a stylesheet as css, without its region markers", () => {
    const page = collection.pages.find((candidate) => candidate.slug.endsWith("make-it-look-like-your-product"));
    const markdown = page ? pageToMarkdown(page, { demosDir }) : "";

    expect(markdown).toContain('```css\n@import "tailwindcss";');
    expect(markdown).toContain("```css\n:root {\n  --primary:");
    expect(markdown).not.toContain("#region");
  });

  it("serializes the home page's actions, install command and reference link", () => {
    const page = collection.pages[0];
    const markdown = page ? pageToMarkdown(page, { demosDir, facts }) : "";

    expect(markdown).toMatch(/^# 68 components on Radix and Tailwind CSS 4\.\n/);
    expect(markdown).toContain("```bash\npnpm add @codefast/ui\n```");
    expect(markdown).toContain("[Browse components](/components)");
    expect(markdown).toContain("[Get started](/guides/tutorials/build-your-first-screen)");
    expect(markdown).toContain("Elements carry a `data-slot`");
    expect(markdown).toContain("[API reference](/api) — ");
    expect(markdown.replaceAll(/```[\s\S]*?```/g, "")).not.toMatch(/<[A-Z]\w+/);
  });

  it("serializes a component page with its Usage region and its API link", () => {
    const page = collection.pages.find((candidate) => candidate.url === "/components/form/select");
    const markdown = page ? pageToMarkdown(page, { demosDir }) : "";

    expect(page?.section).toEqual(["Components", "Form"]);
    expect(markdown).toMatch(/^# Select\n/);
    expect(markdown).toContain("```tsx\nimport {\n  Select,");
    expect(markdown).not.toContain("#region");
    expect(markdown).toContain("[Select in the API tab](/api/select)");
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
    expect(buildSearchRecords(collection.pages)[2]).toMatchObject({
      section: "Guides / Tutorials",
      title: "Build your first screen",
    });
  });
});
