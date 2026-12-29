// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";

import type { ApiPage } from "@internal/docs-api/model";
import { docsContent } from "@internal/docs-content/vite-plugin";

import { appIconPng, faviconIco, linkPreviewPng } from "#node/brand-pictures";
import { contentWords } from "#node/content-words";
import { writeSiteOutput } from "#node/site-output";

const COMMENT = { examples: [], params: [], see: [], summary: [], throws: [], typeParams: [] };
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
          ...COMMENT,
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
  const readBytes = (file: string) => readFileSync(path.join(root, "output", file));
  const read = (file: string) => readBytes(file).toString("utf8");
  const prerender = (address: string, title: string, { body = "", lang = "en" } = {}) => {
    write(
      path.join("output", address, "index.html"),
      `<!doctype html><html lang="${lang}"><head><title>t</title></head><body><nav>Đi tới</nav><article class="[&amp;&gt;p]:m-0" data-pagefind-body="" data-pagefind-meta="site:ui"><h1>${title}</h1>${body}</article></body></html>`,
    );
  };
  /** What each page of an index says of itself, by its address: Pagefind keeps a page in a file of packed JSON. */
  const indexed = (folder: string): Record<string, { content: string; meta: Record<string, string> }> => {
    const fragments = path.join(root, "output", folder, "fragment");

    return Object.fromEntries(
      readdirSync(fragments).map((file) => {
        const page = JSON.parse(
          gunzipSync(readFileSync(path.join(fragments, file)))
            .toString("utf8")
            .replace(/^pagefind_dcd/, ""),
        );

        return [page.url, { content: page.content, meta: page.meta }];
      }),
    );
  };

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "docs-shell-site-output-"));
    write("docs/en/meta.json", JSON.stringify({ pages: ["guides", "box"] }));
    write("docs/en/index.mdx", '---\ntitle: "{{components}} components"\ndescription: The home page.\n---\n');
    write("docs/en/box.mdx", '---\ntitle: Box\ndescription: A box.\n---\n\n<Props pick="Box: label" />\n');
    write("docs/en/guides/meta.json", JSON.stringify({ pages: ["first"], title: "Guides" }));
    write("docs/en/guides/first.mdx", "---\ntitle: First\ndescription: Where to start.\n---\n\nStart here.\n");
  });

  afterEach(() => {
    rmSync(root, { force: true, recursive: true });
  });

  it("lists the packages of a hub in the llms.txt of each language, and none where the site leads to none", async () => {
    write("docs/vi/index.mdx", '---\ntitle: "{{components}} thành phần"\ndescription: Trang chủ.\n---\n');
    write("docs/vi/guides/meta.json", JSON.stringify({ title: "Hướng dẫn" }));
    prerender("/", "Home");
    const facts = { components: "68" };
    const packages = () => [
      { description: "Layout tools.", name: "@fixture/box", url: "https://box.example/llms.txt" },
    ];
    const { api: content } = docsContent({
      apiPages: () => Promise.resolve([BOX]),
      docsDir: path.join(root, "docs"),
      languages: { en: { facts, packages, words: contentWords("en") }, vi: { facts, words: contentWords("vi") } },
      repoRoot: root,
    });

    await writeSiteOutput({
      content,
      outputDir: path.join(root, "output"),
      paths: ["/"],
      site: "hub",
      siteUrl: "https://hub.example",
    });

    expect(read("llms.txt")).toContain("## Packages\n\n- [@fixture/box](https://box.example/llms.txt): Layout tools.");
    expect(read("vi/llms.txt")).not.toContain("## Các gói");
  });

  it("writes the Markdown and the llms.txt of another language under its prefix, a page left in English once", async () => {
    write("docs/vi/index.mdx", '---\ntitle: "{{components}} thành phần"\ndescription: Trang chủ.\n---\n');
    write("docs/vi/guides/meta.json", JSON.stringify({ title: "Hướng dẫn" }));
    write("docs/vi/guides/first.mdx", "---\ntitle: Đầu tiên\ndescription: Bắt đầu ở đâu.\n---\n\nBắt đầu ở đây.\n");
    prerender("/", "Home");
    prerender("/guides/first", "First", { body: "<p>Start here.</p>" });
    prerender("/vi/guides/first", "Đầu tiên", { body: "<p>Bắt đầu ở đâu.</p><p>Bắt đầu ở đây.</p>", lang: "vi" });

    const { api: content } = docsContent({
      apiPages: () => Promise.resolve([BOX]),
      docsDir: path.join(root, "docs"),
      languages: {
        en: { facts: { components: "68" }, words: contentWords("en") },
        vi: { facts: { components: "68" }, words: contentWords("vi") },
      },
      repoRoot: root,
    });
    const report = await writeSiteOutput({
      content,
      outputDir: path.join(root, "output"),
      paths: ["/", "/guides/first", "/vi/guides/first"],
      site: "ui",
      siteUrl: "https://ui.codefastlabs.com/",
    });

    expect(report).toEqual({ markdownFiles: 5, searchRecords: 3 });
    expect(read("guides/first.md")).toBe("# First\n\nWhere to start.\n\nStart here.\n");
    expect(read("vi/guides/first.md")).toBe("# Đầu tiên\n\nBắt đầu ở đâu.\n\nBắt đầu ở đây.\n");
    expect(existsSync(path.join(root, "output/vi/box.md"))).toBe(false);
    expect(read("llms.txt")).not.toContain("/vi/");
    expect(read("vi/llms.txt")).toContain("(https://ui.codefastlabs.com/vi/guides/first.md)");
    expect(read("vi/llms.txt")).toContain("(https://ui.codefastlabs.com/box.md)");
    expect(read("sitemap.xml")).toContain("<loc>https://ui.codefastlabs.com/vi/guides/first</loc>");
    expect(readBytes("og.png")).toEqual(linkPreviewPng({ site: "ui", title: "68 components" }));
    expect(readBytes("vi/og.png")).toEqual(linkPreviewPng({ site: "ui", title: "68 thành phần" }));

    // English pages name their translation, and a word with a đ is read as its readers type it, in the index alone.
    expect(indexed("pagefind")).toEqual({
      "/": { content: "Home.", meta: { site: "ui", title: "Home", title_vi: "68 thành phần" } },
      "/guides/first/": {
        content: "First. Start here.",
        meta: { site: "ui", title: "First", title_vi: "Đầu tiên" },
      },
    });
    expect(indexed("pagefind/vi")).toEqual({
      "/vi/guides/first/": {
        content: "dau dau dau dau day. Đầu tiên. Bắt đầu ở đâu. Bắt đầu ở đây.",
        meta: { site: "ui", title: "Đầu tiên" },
      },
    });
    expect(read("vi/guides/first/index.html")).not.toContain("dau");
  });

  it(
    "writes each page's Markdown, llms.txt, the sitemap, robots.txt, the icons and the search index",
    { timeout: 30_000 },
    async () => {
      prerender("/", "Home");
      prerender("/guides/first", "First");
      // A page that marks nothing to search in is written, and is in no index.
      write("output/box/index.html", "<!doctype html><title>Box</title><h1>Box</h1>");

      const { api: content } = docsContent({
        apiPages: () => Promise.resolve([BOX]),
        docsDir: path.join(root, "docs"),
        languages: { en: { facts: { components: "68" }, words: contentWords("en") } },
        repoRoot: root,
      });
      const report = await writeSiteOutput({
        content,
        outputDir: path.join(root, "output"),
        paths: ["/", "/guides/first", "/box"],
        site: "ui",
        siteUrl: "https://ui.codefastlabs.com/",
      });

      expect(report).toEqual({ markdownFiles: 3, searchRecords: 2 });
      expect(Object.keys(indexed("pagefind")).toSorted()).toEqual(["/", "/guides/first/"]);
      expect(read("index.md")).toBe("# 68 components\n\nThe home page.\n");
      expect(read("guides/first.md")).toBe("# First\n\nWhere to start.\n\nStart here.\n");
      // A component page's Markdown has the props table its page draws.
      expect(read("box.md")).toMatch(/\n\| `label` \(required\) \| `string` \| What the box says\. \|\n/);
      expect(read("llms.txt")).toContain("(https://ui.codefastlabs.com/guides/first.md)");
      expect(read("sitemap.xml")).toContain("<loc>https://ui.codefastlabs.com</loc>");
      expect(read("sitemap.xml")).toContain("<loc>https://ui.codefastlabs.com/guides/first</loc>");
      expect(readBytes("favicon.ico")).toEqual(faviconIco());
      expect(readBytes("apple-touch-icon.png")).toEqual(appIconPng(180));
      expect(read("robots.txt")).toContain("Sitemap: https://ui.codefastlabs.com/sitemap.xml");
      expect(existsSync(path.join(root, "output/pagefind/pagefind-entry.json"))).toBe(true);
    },
  );
});
