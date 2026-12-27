import { act, cleanup, screen } from "@testing-library/react";

import { setCommandPaletteOpen } from "#command-palette-store";
import { CommandPalette, paletteGroups } from "#components/command-palette";
import { en } from "#messages/en";
import { PACKAGE_ENTRIES } from "#site-config";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-content/pages", () => ({
  demos: {},
  manifest: {
    headings: { "guides/how-to/confirm-a-destructive-action": [{ id: "wrap-the-trigger", title: "Wrap the trigger" }] },
    pages: [
      {
        demos: [],
        description: "",
        section: ["Guides", "How-to guides"],
        slug: "guides/how-to/confirm-a-destructive-action",
        sourcePath: "guides/how-to/confirm-a-destructive-action",
        title: "Confirm a destructive action",
        url: "/guides/how-to/confirm-a-destructive-action",
      },
    ],
    tree: [],
  },
  pages: {},
}));

// cmdk scrolls the selected item into view, which jsdom cannot.
beforeAll(() => {
  Element.prototype.scrollIntoView = () => undefined;
});

afterEach(() => {
  act(() => {
    setCommandPaletteOpen(false);
  });
  cleanup();
});

describe("paletteGroups", () => {
  it("lists a package site's pages with where each sits, and no Packages group", () => {
    expect(paletteGroups("ui", "", [], en)).toEqual([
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
    const hit = {
      excerpt: "",
      section: "Guides",
      site: "di",
      title: "Bind a service",
      url: "https://di.codefastlabs.com/b",
    };
    const groups = paletteGroups("ui", "trigger", [hit], en);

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
    expect(paletteGroups("hub", "", [], en)[0]?.rows.map((row) => row.title)).toEqual(
      PACKAGE_ENTRIES.map((entry) => entry.name),
    );
    expect(paletteGroups("hub", "auto-mocking", [], en)[0]?.rows.map((row) => row.title)).toEqual(["di-testing"]);
  });
});

describe("CommandPalette", () => {
  it("searches this site's docs, shows its scope and names the keys in a footer row", () => {
    renderInSite(<CommandPalette />);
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
