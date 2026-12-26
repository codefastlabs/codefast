import type { ManifestPage } from "@internal/docs-content/manifest";
import { act, cleanup, screen, within } from "@testing-library/react";

import { DocsPage } from "#components/docs-page";
import { pageModule } from "#page-loader";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("#components/page-actions", () => ({ PageActions: () => <button type="button">Copy page</button> }));

const { INDEX, PAGE, PAGES } = vi.hoisted(() => {
  const page = (name: string, title: string): ManifestPage => ({
    demos: [],
    description: "Run track() once.",
    lead: "Run `track()` once.",
    section: ["Guides", "How-to guides"],
    slug: "page",
    sourcePath: `guides/how-to/${name}`,
    title,
    url: `/guides/how-to/${name}`,
  });
  const middle = page("page", "A page");

  return {
    INDEX: { ...middle, section: [], sourcePath: "guides/index", title: "Guides", url: "/guides" },
    PAGE: middle,
    PAGES: [page("before", "Before"), middle, page("after", "After")],
  };
});

vi.mock("virtual:docs-content/pages", () => ({
  demos: {},
  manifest: { pages: PAGES, tree: [] },
  pages: { page: () => Promise.resolve({ default: () => <p>The body</p>, toc: [] }) },
}));

async function renderPage(page: ManifestPage): Promise<void> {
  await pageModule("page");
  await act(async () => {
    renderInSite(<DocsPage page={page} />);
  });
}

afterEach(() => {
  cleanup();
});

describe("DocsPage", () => {
  it("draws the code its lead names, and offers the page's actions, source and neighbours", async () => {
    await renderPage(PAGE);

    const article = within(screen.getByRole("article"));

    expect(article.getByRole("heading", { level: 1 }).textContent).toBe("A page");
    expect(article.getByText("How-to guide")).toBeDefined();
    expect(article.getByText("track()").tagName).toBe("CODE");
    expect(article.getByRole("button", { name: "Copy page" })).toBeDefined();
    expect(article.getByText("The body")).toBeDefined();
    expect(article.getByRole("link", { name: /page\.mdx/ }).getAttribute("href")).toContain(
      "/packages/ui/docs/guides/how-to/page.mdx",
    );
    expect(
      within(article.getByRole("navigation", { name: "Pager" }))
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/guides/how-to/before", "/guides/how-to/after"]);
  });

  it("gives a section's index its title, lead and body alone", async () => {
    await renderPage(INDEX);

    const article = within(screen.getByRole("article"));

    expect(article.getByRole("heading", { level: 1 }).textContent).toBe("Guides");
    expect(article.getByText("The body")).toBeDefined();
    expect(article.queryByRole("button", { name: "Copy page" })).toBeNull();
    expect(article.queryByRole("link", { name: /\.mdx/ })).toBeNull();
    expect(article.queryByRole("navigation", { name: "Pager" })).toBeNull();
  });
});
