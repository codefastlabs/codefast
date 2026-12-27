import { cleanup, screen } from "@testing-library/react";

import type { SiteConfig } from "#site/site-config";
import { ApiCategories, pickExamples } from "#tags/api-categories";
import { UI_SITE, renderInSite } from "#tests/unit/support/site";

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

const GALLERY_SITE: SiteConfig = {
  ...UI_SITE,
  tabs: [...UI_SITE.tabs, { id: "components", url: "/components" }],
};

describe("ApiCategories", () => {
  it("draws a card per component category, leaving out the building blocks, opening the API without a gallery", () => {
    renderInSite(<ApiCategories />);

    const links = screen.getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/api#form", "/api#overlay"]);
    expect(links[0]?.textContent).toBe("Form2Button and Input");
    expect(screen.getByText(/: 3 components/)).toBeDefined();
  });

  it("opens each category in the gallery and names the examples the page picks", () => {
    renderInSite(<ApiCategories examples="Form: Input, Button" />, { config: GALLERY_SITE });

    const links = screen.getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/components/form", "/components/overlay"]);
    expect(links[0]?.textContent).toBe("Form2Input, Button");
    expect(links[1]?.textContent).toBe("Overlay1Dialog");
  });

  it("links every component from the section header", () => {
    const HeaderEnd = ApiCategories.headerEnd;

    renderInSite(HeaderEnd === undefined ? null : <HeaderEnd />, { config: GALLERY_SITE });

    expect(screen.getByRole("link").getAttribute("href")).toBe("/components");
    expect(screen.getByRole("link").textContent).toBe("All 3 components");
  });

  it("renders nothing on a site without an API tab", () => {
    renderInSite(<ApiCategories />, { config: { ...UI_SITE, tabs: [] } });

    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("pickExamples", () => {
  const categories = [{ pages: [{ title: "Button" }, { title: "Input" }], title: "Form" }];

  it("reads each category's picks", () => {
    expect(pickExamples("Form: Input, Button", categories)).toEqual(new Map([["Form", ["Input", "Button"]]]));
  });

  it("throws on a category or page the outline lacks", () => {
    expect(() => pickExamples("Layout: Card", categories)).toThrow(/no category "Layout"/);
    expect(() => pickExamples("Form: Sidebar", categories)).toThrow(/"Form" holds no page "Sidebar"/);
  });
});
