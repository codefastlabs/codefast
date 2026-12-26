import { cleanup, screen } from "@testing-library/react";

import { DocsFrame } from "#components/docs-frame";
import { renderInSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

function metaOf(section?: string): Array<string | null> {
  const { container } = renderInSite(
    <DocsFrame crumbs={{ section: [], title: "Page" }} editUrl="https://example.com" section={section} toc={[]}>
      <p>Body</p>
    </DocsFrame>,
  );

  return [...container.querySelectorAll("[data-pagefind-meta]")].map((element) =>
    element.getAttribute("data-pagefind-meta"),
  );
}

describe("DocsFrame", () => {
  it("gives Pagefind one literal key:value per attribute, since a comma would fold the section into the site", () => {
    expect(metaOf("Guides")).toEqual(["site:ui", "section:Guides"]);
  });

  it("names only the site for a page outside a section", () => {
    expect(metaOf()).toEqual(["site:ui"]);
  });

  it("links the breadcrumb folders that have a page, and leaves the others as text", () => {
    renderInSite(
      <DocsFrame
        crumbs={{ section: ["Components", "Form"], title: "Select" }}
        crumbUrls={["/components", undefined]}
        editUrl="https://example.com"
        toc={[]}
      >
        <p>Body</p>
      </DocsFrame>,
    );

    // The phone bar and the article each draw the trail.
    expect(screen.getAllByRole("link", { name: "Components" }).map((link) => link.getAttribute("href"))).toEqual([
      "/components",
      "/components",
    ]);
    expect(screen.queryByRole("link", { name: "Form" })).toBeNull();
  });
});
