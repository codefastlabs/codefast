import { cleanup, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { SiteHeader } from "#components/site-header";
import type { SiteConfig } from "#site-config";
import { renderInSite, UI_SITE } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: { readonly children: ReactNode; readonly to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: "/brand" }),
}));

vi.mock("#components/appearance-menu", () => ({ AppearanceMenu: () => null }));
vi.mock("#components/mobile-menu", () => ({ MobileMenu: () => null }));

const HUB_SITE: SiteConfig = {
  ...UI_SITE,
  id: "hub",
  tabs: [
    { label: "Home", url: "/" },
    { label: "Brand", url: "/brand" },
  ],
};

afterEach(() => {
  cleanup();
});

describe("SiteHeader", () => {
  it("lists every hub tab in the main navigation, then Dấu, and marks the current one", () => {
    renderInSite(<SiteHeader />, HUB_SITE);
    const links = within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/", "/brand", "https://dau.codefastlabs.com"]);
    expect(links[0]?.textContent).toBe("Home");
    expect(links[0]?.getAttribute("aria-current")).toBeNull();
    expect(links[1]?.getAttribute("aria-current")).toBe("page");
  });

  it("gives a package site no main navigation in the org bar", () => {
    renderInSite(<SiteHeader />);

    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
  });

  it("names the package in full on one tab stop, although the name can scroll", () => {
    renderInSite(<SiteHeader />);
    const name = screen.getByRole("link", { name: "@codefast/ui" });

    expect(name.getAttribute("href")).toBe("/");
    expect(name.firstElementChild?.getAttribute("tabindex")).toBe("-1");
  });

  it("names the wide search button by the label it shows, and the icon button by an aria-label", () => {
    renderInSite(<SiteHeader />);
    const [wide, icon] = screen.getAllByRole("button", { name: "Search components" });

    expect(wide?.textContent).toContain("Search components");
    expect(wide?.hasAttribute("aria-label")).toBe(false);
    expect(icon?.getAttribute("aria-label")).toBe("Search components");
  });
});
