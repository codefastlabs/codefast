import type { ManifestPage } from "@internal/docs-content/manifest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { Pre } from "#parts/code/code-block";
import { ComponentSource } from "#tags/component-source";
import { Hero } from "#tags/hero";
import { INSTALL_ID, PageLayoutContext } from "#tags/home-context";
import { InstallCommand } from "#tags/install-command";

const PAGE: ManifestPage = {
  demos: [],
  description: "Run track() once.",
  section: [],
  slug: "index",
  sourcePath: "en/index",
  title: "Home",
  url: "/",
};

function renderHero(page: ManifestPage, children?: ReactNode): HTMLElement {
  return render(
    <PageLayoutContext value={{ layout: "home", page }}>
      <Hero>{children}</Hero>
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

  it("names the place of its install command, for a link to lead to", () => {
    const install = renderHero(PAGE, <InstallCommand package="@codefast/ui" />).querySelector(`#${INSTALL_ID}`);

    expect(install?.textContent).toContain("pnpm add @codefast/ui");
  });

  it("names no such place without one", () => {
    expect(renderHero(PAGE, <p>Needs React 19.</p>).querySelector(`#${INSTALL_ID}`)).toBeNull();
  });

  it("gives each of several programs a tab, with the one that is not open in place but out of reach", () => {
    const hero = renderHero(PAGE, [
      <ComponentSource key="a" code="with();" name="a" path="demos/a.ts" title="With">
        <Pre>with();</Pre>
      </ComponentSource>,
      <ComponentSource key="b" code="without();" name="b" path="demos/b.ts" title="Without">
        <Pre>without();</Pre>
      </ComponentSource>,
    ]);
    const panels = [...hero.querySelectorAll('[role="tabpanel"]')];

    expect(panels.map((panel) => panel.textContent)).toEqual(["with();", "without();"]);
    expect(panels.map((panel) => panel.getAttribute("data-state"))).toEqual(["active", "inactive"]);

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Without" }));

    expect(panels.map((panel) => panel.getAttribute("data-state"))).toEqual(["inactive", "active"]);
  });

  it("draws one program under its title, with no tabs", () => {
    renderHero(
      PAGE,
      <ComponentSource code="with();" name="a" path="demos/a.ts">
        <Pre>with();</Pre>
      </ComponentSource>,
    );

    expect(screen.getByText("a.ts")).toBeDefined();
    expect(screen.queryByRole("tab")).toBeNull();
  });
});
