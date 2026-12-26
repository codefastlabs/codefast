import type { NavNode } from "@internal/docs-content/manifest";
import { cleanup, screen, within } from "@testing-library/react";

import { DocsLayout } from "#components/docs-layout";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-content/pages", () => {
  const guide: NavNode = { title: "First", type: "page", url: "/guides/first" };
  const guides: NavNode = { children: [guide], name: "guides", title: "Guides", type: "folder", url: "/guides" };

  return { demos: {}, manifest: { pages: [], tree: [guides] }, pages: {} };
});

afterEach(() => {
  cleanup();
});

describe("DocsLayout", () => {
  it("puts the page in the main landmark and the sidebar beside it", () => {
    renderInSite(
      <DocsLayout>
        <h1>Page</h1>
      </DocsLayout>,
      { at: "/guides/first" },
    );

    const main = screen.getByRole("main");

    expect(main.getAttribute("id")).toBe("main");
    expect(within(main).getByRole("heading", { name: "Page" })).toBeDefined();
    expect(within(main).queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("navigation", { name: "Docs" }).closest("aside")).not.toBeNull();
  });

  it("shows the navigation it is given in place of the docs tree", () => {
    renderInSite(<DocsLayout nav={<nav aria-label="Components">Parts</nav>}>Page</DocsLayout>, {
      at: "/guides/first",
    });

    expect(screen.getByRole("navigation", { name: "Components" }).closest("aside")).not.toBeNull();
    expect(screen.queryByRole("navigation", { name: "Docs" })).toBeNull();
  });
});
