import type { DocsManifest, ManifestPage } from "@internal/docs-content/manifest";
import { act, cleanup, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { manifest as english } from "virtual:docs-content/pages";

import { setCommandPaletteOpen } from "#command-palette-store";
import type { PaletteGroupsOptions } from "#components/command-palette";
import { CommandPalette, paletteGroups } from "#components/command-palette";
import { DocsContext } from "#docs-context";
import { MessagesContext } from "#messages/context";
import { en } from "#messages/en";
import { vi as vietnamese } from "#messages/vi";
import { translatedDocs } from "#page-loader";
import type { SearchHit } from "#search";
import { PACKAGE_ENTRIES } from "#site-config";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-shell/languages", () => ({ languages: { di: ["vi"], hub: ["vi"], ui: ["vi"] } }));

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

const CONFIRM = "/guides/how-to/confirm-a-destructive-action";

/** The page of the site's manifest in Vietnamese, with `changes`. */
function inVietnamese(changes: Partial<ManifestPage>): DocsManifest {
  return {
    ...english,
    pages: english.pages.map((page) => ({ ...page, section: ["Hướng dẫn", "Hướng dẫn cách làm"], ...changes })),
  };
}

const TRANSLATED: DocsManifest = {
  ...inVietnamese({ title: "Xác nhận một hành động phá hủy" }),
  headings: {
    "guides/how-to/confirm-a-destructive-action": [{ id: "wrap-the-trigger", title: "Đặt nút mở vào trong" }],
  },
};

const HIT: SearchHit = {
  path: "/guides/how-to/bind",
  site: "di",
  title: "Bind a service",
  url: "https://di.codefastlabs.com/guides/how-to/bind",
};

function groupsOf(options: Partial<PaletteGroupsOptions>) {
  return paletteGroups({ hits: [], manifest: english, messages: en, query: "", site: "ui", ...options });
}

/** The addresses a query finds on the Vietnamese site. */
function found(query: string, manifest: DocsManifest = TRANSLATED): ReadonlyArray<string> {
  return groupsOf({ manifest, messages: vietnamese, query }).flatMap((group) => group.rows.map((row) => row.url));
}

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
    expect(groupsOf({})).toEqual([
      {
        kind: "page",
        rows: [{ title: "Confirm a destructive action", url: CONFIRM, where: "Guides · How-to" }],
        title: "Pages",
      },
    ]);
  });

  it("adds matching headings and groups full-text hits by their site", () => {
    const groups = groupsOf({ hits: [HIT], query: "trigger" });

    expect(groups.map((group) => group.title)).toEqual(["Sections", "di"]);
    expect(groups[0]?.rows).toEqual([
      { title: "Wrap the trigger", url: `${CONFIRM}#wrap-the-trigger`, where: "Confirm a destructive action" },
    ]);
    expect(groups[1]?.rows[0]?.where).toBe("Guides · How-to");
  });

  it("lists a page of this site the same whether its title or its text was found", () => {
    const [byTitle] = groupsOf({ query: "destructive" });
    const [byText] = groupsOf({
      hits: [{ path: CONFIRM, site: "ui", title: "As the index has it", url: CONFIRM }],
      query: "undo",
    });

    expect(byText).toEqual({ ...byTitle, title: "ui" });
  });

  it("leads the hub's palette with the packages, matched on name and description", () => {
    expect(groupsOf({ site: "hub" })[0]?.rows.map((row) => row.title)).toEqual(
      PACKAGE_ENTRIES.map((entry) => entry.name),
    );
    expect(groupsOf({ query: "auto-mocking", site: "hub" })[0]?.rows.map((row) => row.title)).toEqual(["di-testing"]);
  });

  it("lists a page once, whether its title, its package or the index found it", () => {
    const hits = [
      { ...HIT, path: "/", title: "Dependency injection", url: "https://di.codefastlabs.com" },
      { ...HIT, path: CONFIRM, site: "codefastlabs.com", url: CONFIRM },
      HIT,
    ];
    const urls = groupsOf({ hits, query: "i", site: "hub" }).flatMap((group) => group.rows.map((row) => row.url));

    expect(urls).toHaveLength(new Set(urls).size);
    expect(urls).toEqual(expect.arrayContaining(hits.map((hit) => hit.url)));
  });
});

describe("paletteGroups in another language", () => {
  it("finds a title with or without its marks, a đ typed as a d too", () => {
    expect(found("hành động")).toEqual([CONFIRM]);
    expect(found("HANH DONG")).toEqual([CONFIRM]);
    expect(found("dat nut")).toEqual([`${CONFIRM}#wrap-the-trigger`]);
  });

  it("finds a translated title by its English words too, and lists it in the reader's language", () => {
    expect(groupsOf({ manifest: TRANSLATED, messages: vietnamese, query: "destructive" })).toEqual([
      {
        kind: "page",
        rows: [{ title: "Xác nhận một hành động phá hủy", url: CONFIRM, where: "Hướng dẫn · Cách làm" }],
        title: "Trang",
      },
    ]);
    expect(found("wrap")).toEqual([`${CONFIRM}#wrap-the-trigger`]);
  });

  it("marks the titles of a page that is still in English, and the packages' descriptions", () => {
    const [pages, sections] = groupsOf({ manifest: inVietnamese({ lang: "en" }), messages: vietnamese, query: "r" });
    const [packages] = groupsOf({ messages: vietnamese, site: "hub" });

    expect(pages?.rows[0]).toMatchObject({ titleLang: "en", where: "Hướng dẫn · Cách làm" });
    expect(pages?.rows[0]?.whereLang).toBeUndefined();
    expect(sections?.rows[0]).toMatchObject({ titleLang: "en", whereLang: "en" });
    expect(packages?.rows[0]).toMatchObject({ url: "https://ui.codefastlabs.com/vi", whereLang: "en" });
  });

  it("says where a result of any site sits in the reader's language", () => {
    const groups = groupsOf({
      hits: [HIT, { ...HIT, path: "/api/select", site: "ui", url: "/api/select" }],
      manifest: TRANSLATED,
      messages: vietnamese,
      query: "bind",
    });

    expect(groups.map((group) => group.rows[0]?.where)).toEqual(["Hướng dẫn · Cách làm", "API"]);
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

  it("lists the pages of the reader's language, an English title marked as such", () => {
    const inLanguage = (manifest: DocsManifest): ReactNode => (
      <MessagesContext value={vietnamese}>
        <DocsContext value={translatedDocs({ manifest, pages: {} })}>
          <CommandPalette />
        </DocsContext>
      </MessagesContext>
    );

    const { unmount } = renderInSite(inLanguage(TRANSLATED));

    act(() => {
      setCommandPaletteOpen(true);
    });

    const title = screen.getByText("Xác nhận một hành động phá hủy");

    expect(title.closest("[role=option]")?.textContent).toContain("Hướng dẫn · Cách làm");
    expect(title.lang).toBe("");

    unmount();
    renderInSite(inLanguage(inVietnamese({ lang: "en" })));

    expect(screen.getByText("Confirm a destructive action").lang).toBe("en");
    expect(screen.getByText("Hướng dẫn · Cách làm").lang).toBe("");
  });
});
