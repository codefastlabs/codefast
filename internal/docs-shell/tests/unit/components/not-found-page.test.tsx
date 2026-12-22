import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { NotFoundPage } from "#components/not-found-page";
import { PACKAGE_ENTRIES } from "#site-config";
import {
  createMemoryConsentStorage,
  createTestRuntime,
  renderInSite,
  TestSite,
  UI_SITE,
} from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { readonly children: ReactNode; readonly to: string }) => <a href={to}>{children}</a>,
}));

afterEach(() => {
  cleanup();
});

describe("NotFoundPage", () => {
  beforeEach(() => {
    render(
      <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
        <NotFoundPage />
      </TestSite>,
    );
  });

  it("puts the whole page in the main landmark", () => {
    expect(screen.getByRole("main").getAttribute("id")).toBe("main");
    expect(within(screen.getByRole("main")).getByRole("heading", { level: 1 })).toBeDefined();
  });

  it("says which docs have no page and offers the overview and this site's search", () => {
    expect(screen.getByText("The ui docs have no page here. Search them, or start from the overview.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Go to the overview" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("button", { name: /^Search components/ }).getAttribute("aria-keyshortcuts")).toBe(
      "Control+K",
    );
  });

  it("links every other package by short name, marking those without a live site as another site", () => {
    const others = screen.getByRole("navigation", { name: "Looking for another package?" });

    expect(
      within(others)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(
      PACKAGE_ENTRIES.filter((entry) => entry.id !== "ui").map((entry) =>
        entry.live ? entry.name : `${entry.name}(opens another site)`,
      ),
    );
    expect(
      within(others)
        .getByRole("link", { name: /^typescript-config\b/ })
        .getAttribute("href"),
    ).toBe("https://github.com/codefastlabs/codefast/tree/main/packages/typescript-config");
    expect(within(others).getByRole("link", { name: "di" }).getAttribute("href")).toBe("https://di.codefastlabs.com");
  });
});

describe("NotFoundPage on the hub", () => {
  it("offers the home page and every package", () => {
    renderInSite(<NotFoundPage />, { ...UI_SITE, id: "hub" });

    expect(screen.getByRole("link", { name: "Go to the home page" }).getAttribute("href")).toBe("/");
    const packages = screen.getByRole("navigation", { name: "Or open a package" });

    expect(within(packages).getAllByRole("link")).toHaveLength(PACKAGE_ENTRIES.length);
  });
});
