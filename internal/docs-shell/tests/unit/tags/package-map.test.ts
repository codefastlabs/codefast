import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";

import { packageEdges } from "#site/package-facts";
import type { PackageFacts } from "#site/site-config";
import { layoutMap, PackageMap } from "#tags/package-map";

const PACKAGES: ReadonlyArray<Pick<PackageFacts, "dependencies" | "group" | "id" | "peers" | "version">> = [
  { dependencies: ["tv"], group: "Interface", id: "ui", peers: [], version: "0.4.0" },
  { dependencies: [], group: "Interface", id: "tv", peers: [], version: "0.4.0" },
  { dependencies: [], group: "Architecture", id: "di", peers: [], version: "0.16.0" },
  { dependencies: [], group: "Tooling", id: "cli", peers: [], version: "0.4.0" },
];

describe("PackageMap", () => {
  afterEach(cleanup);

  it("switches from sentences to the map and its key when the card fits the full drawing", () => {
    render(createElement(PackageMap));

    const card = screen.getByRole("figure");
    const drawing = screen.getByRole("img");
    const width = drawing.getAttribute("viewBox")?.split(" ")[2];
    const fits = `@min-[${width}px]`;

    expect(card.classList).toContain("@container");
    expect(drawing.parentElement?.classList).toContain(`${fits}:block`);
    expect(card.querySelector("dl")?.classList).toContain(`${fits}:hidden`);
    expect(card.querySelector("figcaption")?.classList).toContain(`${fits}:flex`);
  });
});

describe("layoutMap", () => {
  const map = layoutMap(PACKAGES, packageEdges(PACKAGES));

  it("draws one panel per group but tooling, in the groups' order", () => {
    expect(map.panels.map((panel) => panel.group)).toEqual(["Interface", "Architecture", "Analytics"]);
  });

  it("puts a package others depend on before the package that depends on it", () => {
    const [tv, ui] = map.panels[0]?.boxes ?? [];

    expect(tv?.id).toBe("tv");
    expect(ui?.id).toBe("ui");
    expect(ui?.x ?? 0).toBeGreaterThan(tv?.x ?? 0);
  });

  it("lays the panels side by side within the map's width", () => {
    const [first, second] = map.panels;

    expect(second?.x).toBeGreaterThan((first?.x ?? 0) + (first?.width ?? 0));
    expect(map.width).toBeGreaterThanOrEqual(map.panels.reduce((sum, panel) => sum + panel.width, 0));
  });
});
