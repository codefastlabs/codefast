import { buildManifest } from "#build-manifest";
import type { DocPage } from "#collect";

const FIRST: DocPage = {
  demos: ["button-demo"],
  file: "/docs/guides/tutorials/first.mdx",
  frontmatter: { description: "How to start.", title: "First" },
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
});
