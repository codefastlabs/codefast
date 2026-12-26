import { buildSearchRecords } from "#search";

describe("buildSearchRecords", () => {
  it("gives a page its section as one line, and its headings without their depth", () => {
    const page = {
      demos: [],
      file: "/docs/guides/tutorials/first.mdx",
      frontmatter: { description: "How to start.", title: "First" },
      section: ["Guides", "Tutorials"],
      slug: "guides/tutorials/first",
      sourcePath: "guides/tutorials/first",
      toc: [{ depth: 2 as const, id: "install", title: "Install" }],
      url: "/guides/tutorials/first",
    };

    expect(buildSearchRecords([page])).toEqual([
      {
        description: "How to start.",
        headings: [{ id: "install", title: "Install" }],
        section: "Guides / Tutorials",
        title: "First",
        url: "/guides/tutorials/first",
      },
    ]);
  });
});
