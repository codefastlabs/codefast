import type { PresetReference } from "@internal/docs-capture/model";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { presetNavGroups } from "#components/docs-nav";
import { PresetPage } from "#components/presets/preset-page";
import { PresetsIndexPage } from "#components/presets/presets-index-page";
import { formatOptionValue } from "#preset-loader";
import type { SiteConfig } from "#site-config";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { readonly children: ReactNode; readonly to: string }) => <a href={to}>{children}</a>,
  notFound: () => new Error("not found"),
  useLocation: () => ({ pathname: "/presets" }),
}));

vi.mock("virtual:docs-shell/presets", () => {
  // Typed by the package that writes the data, so a field it renames fails here and not on a page.
  const presetReference: PresetReference = {
    presets: [
      {
        description: "Base",
        file: "base.json",
        name: "base",
        own: [{ name: "noEmit", value: true }],
        resolved: [{ name: "noEmit", setIn: "base.json", value: true }],
        source: "pkg/base.json",
      },
      {
        description: "Library",
        extends: "base.json",
        file: "library.json",
        name: "library",
        own: [{ name: "lib", value: ["ES2025"] }],
        resolved: [
          { name: "lib", setIn: "library.json", value: ["ES2025"] },
          { name: "noEmit", setIn: "base.json", value: true },
        ],
        source: "pkg/library.json",
      },
      {
        description: "Build",
        file: "library-build.json",
        name: "library-build",
        overlays: "library.json",
        own: [
          { name: "noEmit", value: false },
          { name: "declaration", value: true },
        ],
        resolved: [],
        source: "pkg/library-build.json",
      },
    ],
    source: "pkg/package.json",
  };

  return { presetReference };
});

const SITE: SiteConfig = {
  contentPath: "packages/typescript-config/docs",
  githubFiles: [],
  id: "typescript-config",
  ref: "main",
  tabs: [{ label: "Overview", url: "/" }],
};

function headings(): Array<string | null> {
  return screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
}

function rowOf(table: string, option: string): Array<string | null> {
  const row = within(screen.getByRole("table", { name: table }))
    .getByText(option)
    .closest("tr");

  return [...(row?.querySelectorAll("td") ?? [])].map(
    (cell) => cell.querySelector("code, .text-muted-foreground:not(.md\\:hidden)")?.textContent ?? null,
  );
}

afterEach(() => {
  cleanup();
});

describe("PresetPage", () => {
  it("shows how to extend the preset, its options, the resolved ones and the build overlay", () => {
    renderInSite(<PresetPage name="library" />, SITE);

    expect(headings()).toEqual(["Use it", "Its own options", "Resolved options", "With the build overlay"]);
    expect(screen.getByLabelText("tsconfig.json, scrollable code").textContent).toBe(
      '{\n  "extends": "@codefast/typescript-config/library.json"\n}',
    );
    expect(rowOf("Resolved options", "noEmit")).toEqual(["noEmit", "true", "base.json"]);
  });

  it("compares each option of the overlay with what the preset resolves to", () => {
    renderInSite(<PresetPage name="library" />, SITE);

    expect(rowOf("What the overlay changes", "noEmit")).toEqual(["noEmit", "true", "false"]);
    expect(rowOf("What the overlay changes", "declaration")).toEqual(["declaration", "not set", "true"]);
  });

  it("leaves out the resolved options of a preset that extends nothing", () => {
    renderInSite(<PresetPage name="base" />, SITE);

    expect(headings()).toEqual(["Use it", "Its own options", "With the build overlay"]);
  });

  it("shows an overlay as something to layer, not to extend", () => {
    renderInSite(<PresetPage name="library-build" />, SITE);

    expect(headings()).toEqual(["Layer it over", "Its own options"]);
    expect(screen.getByLabelText("tsconfig.build.json, scrollable code").textContent).toContain(
      '"@codefast/typescript-config/library-build.json"',
    );
  });
});

describe("PresetsIndexPage", () => {
  it("lists the presets with no heading, then the overlays, and filters both", () => {
    renderInSite(<PresetsIndexPage />, SITE);

    expect(headings()).toEqual(["Overlays"]);
    expect(within(screen.getByRole("region", { name: "Presets" })).getAllByRole("link")).toHaveLength(2);
    expect(screen.getByText("3 files")).toBeDefined();
    fireEvent.change(screen.getByLabelText("Filter presets"), { target: { value: "base" } });
    expect(screen.queryByRole("region", { name: "Overlays" })).toBeNull();
  });
});

describe("presetNavGroups", () => {
  it("leads with the index, then the presets and the overlays", () => {
    expect(presetNavGroups()).toEqual([
      { links: [{ title: "All presets", url: "/presets" }] },
      {
        links: [
          { title: "base", url: "/presets/base" },
          { title: "library", url: "/presets/library" },
        ],
        title: "Presets",
      },
      { links: [{ title: "library-build", url: "/presets/library-build" }], title: "Overlays" },
    ]);
  });
});

describe("formatOptionValue", () => {
  it("writes a value on one line, as the JSON spells it", () => {
    expect(formatOptionValue("ESNext")).toBe('"ESNext"');
    expect(formatOptionValue(["DOM", "ES2025"])).toBe('["DOM", "ES2025"]');
    expect(formatOptionValue([{ name: "next" }])).toBe('[{ "name": "next" }]');
    expect(formatOptionValue([])).toBe("[]");
  });
});
