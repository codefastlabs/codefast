import { cleanup, render, screen, within } from "@testing-library/react";

import { DocsLayout } from "#components/docs-layout";

vi.mock("#components/docs-nav", () => ({
  DocsNav: () => <nav aria-label="Docs">Pages</nav>,
}));

afterEach(() => {
  cleanup();
});

describe("DocsLayout", () => {
  it("puts the page in the main landmark and the sidebar beside it", () => {
    render(
      <DocsLayout>
        <h1>Page</h1>
      </DocsLayout>,
    );

    const main = screen.getByRole("main");

    expect(main.getAttribute("id")).toBe("main");
    expect(within(main).getByRole("heading", { name: "Page" })).toBeDefined();
    expect(within(main).queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("navigation", { name: "Docs" }).closest("aside")).not.toBeNull();
  });
});
