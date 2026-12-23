import type { ManifestPage } from "@internal/docs-content/manifest";
import { cleanup, render, screen } from "@testing-library/react";

import { PageLayoutContext } from "#home-context";
import { Hero } from "#tags/hero";

const PAGE: ManifestPage = {
  demos: [],
  description: "Run track() once.",
  section: [],
  slug: "index",
  sourcePath: "index",
  title: "Home",
  url: "/",
};

function renderHero(page: ManifestPage): HTMLElement {
  return render(
    <PageLayoutContext value={{ layout: "home", page }}>
      <Hero />
    </PageLayoutContext>,
  ).container;
}

afterEach(() => {
  cleanup();
});

describe("Hero", () => {
  it("draws the code the page's lead names", () => {
    renderHero({ ...PAGE, lead: "Run `track()` once." });

    expect(screen.getByText("track()").tagName).toBe("CODE");
  });

  it("shows the description of a page whose lead names no code", () => {
    const hero = renderHero(PAGE);

    expect(screen.getByText("Run track() once.")).toBeDefined();
    expect(hero.querySelector("code")).toBeNull();
  });
});
