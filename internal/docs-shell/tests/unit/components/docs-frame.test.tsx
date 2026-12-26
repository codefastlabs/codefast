import { cleanup, screen, within } from "@testing-library/react";

import type { DocsFrameProps } from "#components/docs-frame";
import { DocsFrame } from "#components/docs-frame";
import { renderInSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

function renderFrame(props: Partial<DocsFrameProps> = {}): HTMLElement {
  return renderInSite(
    <DocsFrame editUrl="https://example.com" lead="What it is." section={[]} title="Page" toc={[]} {...props}>
      <p>Body</p>
    </DocsFrame>,
  ).container;
}

function metaOf(section: ReadonlyArray<string>): Array<string | null> {
  return [...renderFrame({ section }).querySelectorAll("[data-pagefind-meta]")].map((element) =>
    element.getAttribute("data-pagefind-meta"),
  );
}

describe("DocsFrame", () => {
  it("opens the article with its title and lead, and draws the code the lead names", () => {
    renderFrame({ lead: "Run `track()` once." });

    const article = within(screen.getByRole("article"));

    expect(article.getByRole("heading", { level: 1 }).textContent).toBe("Page");
    expect(article.getByText("track()").tagName).toBe("CODE");
    expect(article.queryByRole("list", { name: "Concepts" })).toBeNull();
  });

  it("names the kind of page above its title, out of the search, and what it covers under its lead", () => {
    renderFrame({ concepts: ["bind", "resolve"], eyebrow: "Example 01" });

    expect(screen.getByText("Example 01").getAttribute("data-pagefind-ignore")).toBe("");
    expect(
      within(screen.getByRole("list", { name: "Concepts" }))
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["bind", "resolve"]);
  });

  it("stands in the main landmark, beside the navigation the page brings", () => {
    renderFrame({ nav: <nav aria-label="Components">Parts</nav> });

    expect(within(screen.getByRole("main")).getByRole("article")).toBeDefined();
    expect(screen.getByRole("navigation", { name: "Components" }).closest("main")).toBeNull();
  });

  it("gives Pagefind one literal key:value per attribute, since a comma would fold the section into the site", () => {
    expect(metaOf(["Guides", "How-to guides"])).toEqual(["site:ui", "section:Guides"]);
  });

  it("names only the site for a page outside a section", () => {
    expect(metaOf([])).toEqual(["site:ui"]);
  });

  it("links the breadcrumb folders that have a page, and leaves the others as text", () => {
    renderFrame({ folderUrls: ["/components", undefined], section: ["Components", "Form"], title: "Select" });

    // The phone bar and the article each draw the trail.
    expect(screen.getAllByRole("link", { name: "Components" }).map((link) => link.getAttribute("href"))).toEqual([
      "/components",
      "/components",
    ]);
    expect(screen.queryByRole("link", { name: "Form" })).toBeNull();
  });
});
