import { AppearanceProvider } from "@codefast/theme";
import { cleanup, screen, within } from "@testing-library/react";
import type { JSX } from "react";

import { SiteHeader } from "#frame/site-header";
import type { SiteConfig } from "#site/site-config";
import { renderInSite, UI_SITE } from "#tests/unit/support/site";

vi.mock("#frame/appearance-menu", () => ({ AppearanceMenu: () => null }));
vi.mock("#frame/mobile-menu", () => ({ MobileMenu: () => null }));

/** The header as a page has it, whose logo copies in the colors of the page's appearance. */
function Header(): JSX.Element {
  return (
    <AppearanceProvider>
      <SiteHeader />
    </AppearanceProvider>
  );
}

const HUB_SITE: SiteConfig = { ...UI_SITE, id: "hub", tabs: [] };

afterEach(() => {
  cleanup();
});

describe("SiteHeader", () => {
  it("leads from the hub's main navigation to Dấu alone, and from the logo to the home", () => {
    renderInSite(<Header />, { at: "/brand", config: HUB_SITE });
    const links = within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(["https://dau.codefastlabs.com"]);
    expect(screen.getByRole("link", { name: "codefastlabs home" }).textContent).toBe("codefastlabs");
  });

  it("calls a tab the page only where the tab opens it, and current on the pages under it", () => {
    const current = (pathname: string): ReadonlyArray<ReadonlyArray<string | null>> => {
      cleanup();
      renderInSite(<Header />, { at: pathname });

      return within(screen.getByRole("navigation", { name: "ui sections" }))
        .getAllByRole("link")
        .filter((link) => link.hasAttribute("aria-current"))
        .map((link) => [link.textContent, link.getAttribute("aria-current")]);
    };

    expect(current("/")).toEqual([["Overview", "page"]]);
    expect(current("/api")).toEqual([["API", "page"]]);
    expect(current("/api/button")).toEqual([["API", "true"]]);
  });

  it("gives a package site no main navigation in the org bar", () => {
    renderInSite(<Header />, { at: "/" });

    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
  });

  it("names the package in full on one tab stop, although the name can scroll", () => {
    renderInSite(<Header />, { at: "/" });
    const name = screen.getByRole("link", { name: "@codefast/ui" });

    expect(name.getAttribute("href")).toBe("/");
    expect(name.firstElementChild?.getAttribute("tabindex")).toBe("-1");
  });

  it("names the wide search button by the label it shows, and the icon button by an aria-label", () => {
    renderInSite(<Header />, { at: "/" });
    const [wide, icon] = screen.getAllByRole("button", { name: "Search components" });

    expect(wide?.textContent).toContain("Search components");
    expect(wide?.hasAttribute("aria-label")).toBe(false);
    expect(icon?.getAttribute("aria-label")).toBe("Search components");
  });
});
