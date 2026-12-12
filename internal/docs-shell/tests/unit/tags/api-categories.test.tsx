import { cleanup, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { ApiCategories } from "#tags/api-categories";
import { UI_SITE, renderInSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    className,
    hash,
    to,
  }: {
    readonly children: ReactNode;
    readonly className: string;
    readonly hash?: string;
    readonly to: string;
  }) => (
    <a className={className} href={hash === undefined ? to : `${to}#${hash}`}>
      {children}
    </a>
  ),
}));

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: {
    categories: [
      {
        pages: [
          { slug: "button", title: "Button" },
          { slug: "input", title: "Input" },
        ],
        title: "Form",
      },
      { pages: [{ slug: "dialog", title: "Dialog" }], title: "Overlay" },
      { pages: [{ slug: "hooks", title: "Hooks" }], title: "Building blocks" },
    ],
  },
  apiPages: {},
}));

afterEach(() => {
  cleanup();
});

describe("ApiCategories", () => {
  it("draws a card per component category, leaving out the building blocks", () => {
    renderInSite(<ApiCategories />);

    const links = screen.getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/api#form", "/api#overlay"]);
    expect(links[0]?.textContent).toBe("Form2Button and Input");
    expect(screen.getByText(/3 pages in 2 categories/)).toBeDefined();
  });

  it("renders nothing on a site without an API tab", () => {
    renderInSite(<ApiCategories />, { ...UI_SITE, tabs: [] });

    expect(screen.queryByRole("list")).toBeNull();
  });
});
