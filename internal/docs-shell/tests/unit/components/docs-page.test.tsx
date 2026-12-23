import type { ManifestPage } from "@internal/docs-content/manifest";
import { act, cleanup, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { DocsPage } from "#components/docs-page";
import { pageModule } from "#page-loader";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("#components/docs-frame", () => ({
  DocsFrame: ({ children }: { readonly children: ReactNode }) => <main>{children}</main>,
}));

vi.mock("#components/docs-pager", () => ({ DocsPager: () => <p>Pager</p> }));

vi.mock("#components/page-actions", () => ({ PageActions: () => <button type="button">Copy page</button> }));

vi.mock("virtual:docs-content/pages", () => ({
  demos: {},
  manifest: { pages: [], tree: [] },
  pages: { page: () => Promise.resolve({ default: () => <p>The body</p>, toc: [] }) },
}));

const PAGE: ManifestPage = {
  demos: [],
  description: "Run track() once.",
  lead: "Run `track()` once.",
  section: ["Guides"],
  slug: "page",
  sourcePath: "guides/how-to/page",
  title: "A page",
  url: "/guides/how-to/page",
};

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
  it("draws the code its lead names, and offers the page's actions, source and pager", async () => {
    await renderPage(PAGE);

    expect(screen.getByText("track()").tagName).toBe("CODE");
    expect(screen.getByRole("button", { name: "Copy page" })).toBeDefined();
    expect(screen.getByRole("link").getAttribute("href")).toContain("/packages/ui/docs/guides/how-to/page.mdx");
    expect(screen.getByText("Pager")).toBeDefined();
  });

  it("gives a section's index its title, lead and body alone", async () => {
    await renderPage({ ...PAGE, sourcePath: "guides/index", url: "/guides" });

    expect(screen.getByText("The body")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText("Pager")).toBeNull();
  });
});
