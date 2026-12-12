import { cleanup, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { BuildingBlocks } from "#tags/building-blocks";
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

afterEach(() => {
  cleanup();
});

describe("BuildingBlocks", () => {
  it("counts and names the hooks, variants and primitives the package exports", () => {
    renderInSite(<BuildingBlocks />);

    const titles = screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);

    expect(titles).toHaveLength(3);
    expect(titles[0]).toMatch(/^\d+ hooks$/);
    expect(titles[1]).toMatch(/^\d+ variant functions$/);
    expect(titles[2]).toMatch(/^\d+ primitives$/);
    expect(screen.getByText("buttonVariants()")).toBeDefined();
  });

  it("links its API group from the section header, only on a site with an API tab", () => {
    const HeaderEnd = BuildingBlocks.headerEnd;

    renderInSite(HeaderEnd === undefined ? null : <HeaderEnd />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/api#building-blocks");

    cleanup();
    renderInSite(HeaderEnd === undefined ? null : <HeaderEnd />, { ...UI_SITE, tabs: [] });
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders nothing for a package with no building blocks", () => {
    renderInSite(<BuildingBlocks />, { ...UI_SITE, id: "theme" });

    expect(screen.queryByRole("heading")).toBeNull();
  });
});
