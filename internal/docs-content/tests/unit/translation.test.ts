import type { DocsCollection } from "#collect";
import { collectDocs, docsIn } from "#collect";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { meta, page, writeDocsFixture } from "#tests/support/docs-fixture";
import { IN_BOTH } from "#tests/support/words";

/** Two guides under a folder with an index, and the words of that folder in Vietnamese. */
const SITE = {
  "en/guides/first.mdx": page("First", "## What's new?"),
  "en/guides/index.mdx": page("Guides"),
  "en/guides/meta.json": JSON.stringify({
    description: "Where to start.",
    pages: ["second", "first"],
    title: "Guides",
  }),
  "en/guides/second.mdx": page("Second"),
  "en/index.mdx": page("Home"),
  "en/meta.json": meta(["guides"]),
  "vi/guides/meta.json": JSON.stringify({ description: "Bắt đầu từ đâu.", title: "Hướng dẫn" }),
};

let fixture: DocsFixture | undefined;

function collect(files: Readonly<Record<string, string>>): DocsCollection {
  fixture = writeDocsFixture(files);

  return collectDocs({ docsDir: fixture.docsDir, languages: IN_BOTH });
}

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

describe("collectTranslation", () => {
  it("lists the pages of a language in the order of the English ones, each in English until it is translated", () => {
    const docs = collect({ ...SITE, "vi/guides/first.mdx": page("Trang đầu", "## Có gì mới?") });
    const { pages } = docsIn(docs, "vi");

    expect(
      pages.map(({ frontmatter, language, sourcePath, url }) => [url, language, sourcePath, frontmatter.title]),
    ).toEqual([
      ["/", "en", "en/index", "Home"],
      ["/guides", "en", "en/guides/index", "Guides"],
      ["/guides/second", "en", "en/guides/second", "Second"],
      ["/guides/first", "vi", "vi/guides/first", "Trang đầu"],
    ]);
    // A page's address, and the ids a link to one of its sections names, are the same in every language.
    expect(pages.at(-1)).toMatchObject({
      section: ["Hướng dẫn"],
      slug: "guides/first",
      toc: [{ depth: 2, id: "whats-new", title: "Có gì mới?" }],
    });
    expect(docsIn(docs, "en").pages.map((entry) => entry.language)).toEqual(["en", "en", "en", "en"]);
  });

  it("titles the tree in the language, and marks the title of a page that is still in English", () => {
    const docs = collect({ ...SITE, "vi/guides/first.mdx": page("Trang đầu", "## Có gì mới?") });

    expect(docsIn(docs, "vi").tree).toEqual([
      {
        children: [
          { lang: "en", title: "Second", type: "page", url: "/guides/second" },
          { title: "Trang đầu", type: "page", url: "/guides/first" },
        ],
        description: "Bắt đầu từ đâu.",
        name: "guides",
        title: "Hướng dẫn",
        type: "folder",
        url: "/guides",
      },
    ]);
    expect(docs.tree).toEqual([expect.objectContaining({ title: "Guides" })]);
  });

  it("takes the exports a page is about from its English page, which alone names them", () => {
    const docs = collect({
      ...SITE,
      "en/guides/first.mdx": "---\ntitle: First\ndescription: About it.\napis: [createThing]\n---\n",
      "vi/guides/first.mdx": page("Trang đầu", ""),
    });

    expect(docsIn(docs, "vi").pages.at(-1)?.frontmatter.apis).toEqual(["createThing"]);
  });

  it.each([
    [
      "a translation of no page",
      { "vi/guides/third.mdx": page("Trang ba") },
      "vi/guides/third.mdx: translates no page of en/",
    ],
    [
      "a translation in a folder with no English page",
      { "vi/notes/first.mdx": page("Trang đầu") },
      "vi/notes/first.mdx: translates no page of en/",
    ],
    ["an order of its own", { "vi/meta.json": meta(["guides"]) }, "vi/meta.json: translates no page of en/"],
    [
      "a folder whose title is not translated",
      {
        "en/how-to/a.mdx": page("A"),
        "en/how-to/meta.json": meta(["a"], "How-to"),
        "en/meta.json": meta(["guides", "how-to"]),
      },
      'vi/how-to/meta.json: a folder of vi pages has a meta.json with its "title"',
    ],
    [
      "a folder whose line is not translated",
      { "vi/guides/meta.json": JSON.stringify({ title: "Hướng dẫn" }) },
      'vi/guides/meta.json: a folder of vi pages has a meta.json with its "title" and "description"',
    ],
    [
      "a folder that lists its pages again",
      { "vi/guides/meta.json": meta(["first", "second"], "Hướng dẫn") },
      "vi/guides/meta.json:",
    ],
  ])("rejects %s", (_case, files, message) => {
    expect(() => collect({ ...SITE, ...files })).toThrow(message);
  });

  it("leaves out the hidden files a system puts in a folder", () => {
    expect(() => collect({ ...SITE, "vi/.DS_Store": "", "vi/index.mdx": page("Trang chủ") })).not.toThrow();
  });

  it("rejects a language with no page translated yet", () => {
    expect(() => collect(SITE)).toThrow("vi/: has no page yet");
  });

  it("asks for no folder where a language has no translated page and no folder to title", () => {
    const docs = collect({
      "en/a.mdx": page("A"),
      "en/index.mdx": page("Home"),
      "en/meta.json": meta(["a"]),
      "vi/index.mdx": page("Trang chủ"),
    });

    expect(docsIn(docs, "vi").pages.map((entry) => entry.frontmatter.title)).toEqual(["Trang chủ", "A"]);
  });
});
