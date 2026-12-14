import type { NavNode } from "@internal/docs-content/manifest";

import { navGroups } from "#components/docs-nav";

const TREE: ReadonlyArray<NavNode> = [
  { title: "Overview", type: "page", url: "/" },
  {
    children: [
      {
        children: [{ title: "First", type: "page", url: "/guides/tutorials/first" }],
        name: "tutorials",
        title: "Tutorials",
        type: "folder",
      },
      {
        children: [{ title: "Bind", type: "page", url: "/guides/how-to/bind" }],
        name: "how-to",
        title: "How-to guides",
        type: "folder",
      },
    ],
    name: "guides",
    title: "Guides",
    type: "folder",
    url: "/guides",
  },
  {
    children: [{ title: "Tokens", type: "page", url: "/examples/tokens" }],
    name: "examples",
    title: "Examples",
    type: "folder",
  },
];

describe("navGroups", () => {
  it("shows the tab the page is in, led by its own page, its folders as headings", () => {
    expect(navGroups(TREE, "/guides/how-to/bind")).toEqual([
      { links: [{ title: "All guides", url: "/guides" }] },
      { links: [{ title: "First", url: "/guides/tutorials/first" }], title: "Tutorials" },
      { links: [{ title: "Bind", url: "/guides/how-to/bind" }], title: "How-to guides" },
    ]);
  });

  it("leaves out the lead link when the tab has no page of its own", () => {
    expect(navGroups(TREE, "/examples/tokens")).toEqual([{ links: [{ title: "Tokens", url: "/examples/tokens" }] }]);
  });
});
