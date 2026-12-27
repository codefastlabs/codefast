import { buildManifest } from "#build-manifest";
import type { DocPage } from "#page";

const FIRST: DocPage = {
  demos: ["button-demo"],
  file: "/docs/en/guides/tutorials/first.mdx",
  frontmatter: { description: "How to start.", title: "First" },
  language: "en",
  section: ["Guides", "Tutorials"],
  slug: "guides/tutorials/first",
  sourcePath: "en/guides/tutorials/first",
  toc: [{ depth: 2, id: "install", title: "Install" }],
  url: "/guides/tutorials/first",
};

describe("buildManifest", () => {
  it("gives a page without its file, and its headings by its slug without their depth", () => {
    const tree = [{ title: "First", type: "page" as const, url: "/guides/tutorials/first" }];

    expect(buildManifest({ pages: [FIRST], translations: new Map(), tree })).toEqual({
      headings: { "guides/tutorials/first": [{ id: "install", title: "Install" }] },
      pages: [
        {
          demos: ["button-demo"],
          description: "How to start.",
          section: ["Guides", "Tutorials"],
          slug: "guides/tutorials/first",
          sourcePath: "en/guides/tutorials/first",
          title: "First",
          url: "/guides/tutorials/first",
        },
      ],
      tree,
    });
  });

  it("says in every language which ones a page is translated into, and marks the page that is still in English", () => {
    const second = { ...FIRST, slug: "second", url: "/second" };
    const translated = { ...second, frontmatter: { ...second.frontmatter, title: "Trang hai" }, language: "vi" };
    const docs = {
      pages: [FIRST, second],
      translations: new Map([["vi", { pages: [FIRST, translated], tree: [] }]]),
      tree: [],
    };
    const listed = (language?: string) =>
      buildManifest(docs, language).pages.map(({ lang, title, translations }) => ({ lang, title, translations }));

    expect(listed()).toEqual([
      { lang: undefined, title: "First", translations: undefined },
      { lang: undefined, title: "First", translations: ["vi"] },
    ]);
    expect(listed("vi")).toEqual([
      { lang: "en", title: "First", translations: undefined },
      { lang: undefined, title: "Trang hai", translations: ["vi"] },
    ]);
  });
});
