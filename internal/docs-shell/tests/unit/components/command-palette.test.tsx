import { act, cleanup, render, screen } from "@testing-library/react";

import { setCommandPaletteOpen } from "#command-palette-store";
import { CommandPalette, paletteGroups } from "#components/command-palette";
import { PACKAGE_ENTRIES } from "#site-config";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));

vi.mock("virtual:docs-content/pages", () => ({
  demos: {},
  manifest: {
    pages: [],
    search: [
      {
        description: "",
        headings: [{ id: "wrap-the-trigger", title: "Wrap the trigger" }],
        section: "Guides / How-to guides",
        title: "Confirm a destructive action",
        url: "/guides/how-to/confirm-a-destructive-action",
      },
    ],
    tree: [],
  },
  pages: {},
}));

// cmdk scrolls the selected item into view and measures the list; jsdom has neither.
beforeAll(() => {
  Element.prototype.scrollIntoView = () => undefined;
  globalThis.ResizeObserver ??= class {
    disconnect(): void {}
    observe(): void {}
    unobserve(): void {}
  };
});

afterEach(() => {
  act(() => {
    setCommandPaletteOpen(false);
  });
  cleanup();
});

describe("paletteGroups", () => {
  it("lists a package site's pages with where each sits, and no Packages group", () => {
    expect(paletteGroups("ui", "", [])).toEqual([
      {
        kind: "page",
        rows: [
          {
            title: "Confirm a destructive action",
            url: "/guides/how-to/confirm-a-destructive-action",
            where: "Guides · How-to",
          },
        ],
        title: "Pages",
      },
    ]);
  });

  it("adds matching headings and groups full-text hits by their site", () => {
    const groups = paletteGroups("ui", "trigger", [
      { excerpt: "", section: "Guides", site: "di", title: "Bind a service", url: "https://di.codefastlabs.com/b" },
    ]);

    expect(groups.map((group) => group.title)).toEqual(["Sections", "di"]);
    expect(groups[0]?.rows).toEqual([
      {
        title: "Wrap the trigger",
        url: "/guides/how-to/confirm-a-destructive-action#wrap-the-trigger",
        where: "Confirm a destructive action",
      },
    ]);
    expect(groups[1]?.rows[0]?.where).toBe("Guides");
  });

  it("leads the hub's palette with the packages, matched on name and description", () => {
    expect(paletteGroups("hub", "", [])[0]?.rows.map((row) => row.title)).toEqual(
      PACKAGE_ENTRIES.map((entry) => entry.name),
    );
    expect(paletteGroups("hub", "auto-mocking", [])[0]?.rows.map((row) => row.title)).toEqual(["di-testing"]);
  });
});

describe("CommandPalette", () => {
  it("searches this site's docs, shows its scope and names the keys in a footer row", () => {
    render(
      <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
        <CommandPalette />
      </TestSite>,
    );
    act(() => {
      setCommandPaletteOpen(true);
    });

    const dialog = screen.getByRole("dialog", { name: "Search components" });

    expect(screen.getByPlaceholderText("Search components")).toBeDefined();
    // jsdom is not an Apple platform, so the shortcut reads Ctrl K.
    expect(dialog.textContent).toContain("↑↓Move↵OpenEscCloseCtrl KOpen or close");
    expect(screen.getByRole("option", { name: /Confirm a destructive action/ }).textContent).toContain(
      "Guides · How-to",
    );
  });
});
