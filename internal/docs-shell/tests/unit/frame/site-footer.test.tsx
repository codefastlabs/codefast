import { cleanup, screen, within } from "@testing-library/react";

import { SiteFooter } from "#frame/site-footer";
import { allPackageFacts } from "#site/site-config";
import type { SiteConfig } from "#site/site-config";
import { renderInSite, UI_SITE } from "#tests/unit/support/site";

const HUB_SITE: SiteConfig = { ...UI_SITE, id: "hub" };

function renderAt(pathname: string, config?: SiteConfig): void {
  renderInSite(<SiteFooter />, { at: pathname, config });
}

function currentLinks(): ReadonlyArray<ReadonlyArray<string | null>> {
  return screen
    .getAllByRole("link")
    .filter((link) => link.hasAttribute("aria-current"))
    .map((link) => [link.textContent, link.getAttribute("aria-current")]);
}

afterEach(() => {
  cleanup();
});

describe("SiteFooter", () => {
  it("marks the package as the current page on its home, and as the current site on every other page", () => {
    renderAt("/");
    expect(currentLinks()).toEqual([["ui", "page"]]);
    cleanup();

    renderAt("/components/button");
    expect(currentLinks()).toEqual([["ui", "true"]]);
  });

  it.each([
    ["/", []],
    ["/brand", [["Brand", "page"]]],
    ["/privacy", [["Privacy", "page"]]],
  ])("marks the hub's own page at %s", (pathname, current) => {
    renderAt(pathname, HUB_SITE);
    expect(currentLinks()).toEqual(current);
  });

  it("does not mark a package site's own /privacy as the hub's", () => {
    renderAt("/privacy");
    expect(currentLinks()).toEqual([["ui", "true"]]);
  });

  it.each([
    ["a package's site", undefined],
    ["the hub", HUB_SITE],
  ])("leads to the sponsor page from %s", (_site, config) => {
    renderAt("/", config);

    expect(screen.getByRole("link", { name: /^Sponsor/ }).getAttribute("href")).toBe(
      "https://github.com/sponsors/codefastlabs",
    );
  });

  it("ends the first package column where a group ends", () => {
    renderAt("/");
    const list = screen.getByRole("heading", { name: "Packages" }).nextElementSibling as HTMLElement;
    const rows = Number(/repeat\((\d+),/.exec(list.style.gridTemplateRows)?.[1]);
    const groups = allPackageFacts().map((facts) => facts.group);

    expect(within(list).getAllByRole("listitem")).toHaveLength(groups.length);
    expect(rows).toBeGreaterThanOrEqual(groups.length / 2);
    expect(rows).toBeLessThan(groups.length);
    expect(groups[rows]).not.toBe(groups[rows - 1]);
  });
});
