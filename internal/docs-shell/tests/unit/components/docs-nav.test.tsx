import type { CommandEntry } from "@internal/docs-capture/model";
import type { NavNode } from "@internal/docs-content/manifest";
import { cleanup, screen } from "@testing-library/react";

import { DocsNav, navGroups } from "#components/docs-nav";
import { en } from "#messages/en";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-content/pages", () => {
  const tree: ReadonlyArray<NavNode> = [
    { title: "Home", type: "page", url: "/" },
    {
      children: [
        {
          children: [{ title: "Your first container", type: "page", url: "/guides/tutorials/first" }],
          name: "tutorials",
          title: "Tutorials",
          type: "folder",
        },
      ],
      name: "guides",
      title: "Guides",
      type: "folder",
      url: "/guides",
    },
  ];

  return { demos: {}, manifest: { pages: [], tree }, pages: {} };
});

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: {
    categories: [{ pages: [{ exports: [], slug: "container", title: "Container" }], title: "Core" }],
    packageName: "@codefast/di",
    version: "1.0.0",
  },
  apiPages: {},
}));

vi.mock("virtual:docs-shell/commands", () => {
  const command: CommandEntry = {
    description: "Report broken links",
    group: "audit",
    name: "audit:links",
    options: [],
    source: "packages/cli/src/audit/links/command.ts",
    target: { help: "A file or directory to scan" },
  };

  return { captures: {}, commandReference: { commands: [command], source: "packages/cli/src/commands.ts" } };
});

afterEach(() => {
  cleanup();
});

describe("DocsNav", () => {
  // On a page, the link to the list above it is under the same path, which the router would mark as well.
  it.each([
    ["the list of guides", "/guides", "All guides"],
    ["a guide", "/guides/tutorials/first", "Your first container"],
    ["the API overview", "/api", "API overview"],
    ["an API page", "/api/container", "Container"],
    ["the list of commands", "/commands", "All commands"],
    ["a command", "/commands/audit-links", "audit:links"],
  ])("marks one link as the current page on %s", (_what, at, title) => {
    renderInSite(<DocsNav />, { at });

    const marked = screen.getAllByRole("link").filter((link) => link.hasAttribute("aria-current"));

    expect(marked.map((link) => [link.textContent, link.getAttribute("aria-current")])).toEqual([[title, "page"]]);
    expect(screen.getAllByRole("link").length).toBeGreaterThan(1);
  });
});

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
    expect(navGroups(TREE, "/guides/how-to/bind", en)).toEqual([
      { links: [{ title: "All guides", url: "/guides" }] },
      { links: [{ title: "First", url: "/guides/tutorials/first" }], title: "Tutorials" },
      { links: [{ title: "Bind", url: "/guides/how-to/bind" }], title: "How-to guides" },
    ]);
  });

  it("leaves out the lead link when the tab has no page of its own", () => {
    expect(navGroups(TREE, "/examples/tokens", en)).toEqual([
      { links: [{ title: "Tokens", url: "/examples/tokens" }] },
    ]);
  });
});
