import { buildManifest } from "#build-manifest";
import type { DocPage } from "#page";

const FIRST: DocPage = {
  demos: ["button-demo"],
  file: "/docs/guides/tutorials/first.mdx",
  frontmatter: { description: "How to start.", title: "First" },
  language: "en",
  section: ["Guides", "Tutorials"],
  slug: "guides/tutorials/first",
  sourcePath: "guides/tutorials/first",
  toc: [{ depth: 2, id: "install", title: "Install" }],
  url: "/guides/tutorials/first",
};

describe("buildManifest", () => {
  it("gives a page without its file, and its headings by its slug without their depth", () => {
    const tree = [{ title: "First", type: "page" as const, url: "/guides/tutorials/first" }];

    expect(buildManifest({ pages: [FIRST], tree })).toEqual({
      headings: { "guides/tutorials/first": [{ id: "install", title: "Install" }] },
      pages: [
        {
          demos: ["button-demo"],
          description: "How to start.",
          section: ["Guides", "Tutorials"],
          slug: "guides/tutorials/first",
          sourcePath: "guides/tutorials/first",
          title: "First",
          url: "/guides/tutorials/first",
        },
      ],
      tree,
    });
  });

  it("marks a page in another language than the manifest's, and only that one", () => {
    const translated = { ...FIRST, language: "vi", sourcePath: "vi/guides/tutorials/second", slug: "second" };
    const { pages } = buildManifest({ pages: [FIRST, translated], tree: [] }, "vi");

    expect(pages.map((page) => page.lang)).toEqual(["en", undefined]);
  });
});
