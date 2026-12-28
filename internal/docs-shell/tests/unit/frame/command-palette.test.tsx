import type { DocsManifest, ManifestPage } from "@internal/docs-content/manifest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { manifest as english } from "virtual:docs-content/pages";

import { DocsContext } from "#data/docs-context";
import { translatedDocs } from "#data/page-loader";
import type { PaletteGroupsOptions } from "#frame/command-palette";
import { CommandPalette, paletteGroups } from "#frame/command-palette";
import { openOverlay } from "#lib/overlay";
import { MessagesContext } from "#messages/context";
import { en } from "#messages/en";
import { vi as vietnamese } from "#messages/vi";
import type { SearchAnswer, SearchHit } from "#search/search";
import { prepareSearch, searchSites } from "#search/search";
import type { SiteConfig } from "#site/site-config";
import { PACKAGE_ENTRIES } from "#site/site-config";
import { stubPointer } from "#tests/unit/support/pointer";
import type { RenderInSiteOptions } from "#tests/unit/support/site";
import { renderInSite, UI_SITE } from "#tests/unit/support/site";

/** A search that gives these answers one after the other, each when it is there. */
const answering = vi.hoisted(
  () =>
    async function* (...answers: ReadonlyArray<Promise<SearchAnswer>>): AsyncGenerator<SearchAnswer, void> {
      for (const answer of answers) {
        yield await answer;
      }
    },
);

// Sites that never answer, but where a test says what they do.
vi.mock(import("#search/search"), async (load) => ({
  ...(await load()),
  prepareSearch: vi.fn<typeof prepareSearch>(),
  searchSites: vi.fn<typeof searchSites>(() => answering(new Promise(() => undefined))),
}));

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
        sourcePath: "en/guides/how-to/confirm-a-destructive-action",
        title: "Confirm a destructive action",
        url: "/guides/how-to/confirm-a-destructive-action",
      },
    ],
    tree: [],
  },
  pages: {},
}));

const CONFIRM = "/guides/how-to/confirm-a-destructive-action";

const HUB_SITE: SiteConfig = { ...UI_SITE, id: "hub" };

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
  cleanup();
  vi.unstubAllGlobals();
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

  it("finds a title by its words in any order, as the name of a file joins them too", () => {
    for (const query of ["destructive-action", "action confirm"]) {
      expect(groupsOf({ query }).flatMap((group) => group.rows.map((row) => row.url))).toEqual([CONFIRM]);
    }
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

/** Opens the palette of a site, the ui one unless a test names another, with `query` typed, and returns its field. */
function openWith(query: string, options: RenderInSiteOptions = {}): HTMLElement {
  renderInSite(<CommandPalette />, { config: UI_SITE, ...options });
  act(() => {
    openOverlay("search");
  });

  const field = screen.getByRole("combobox");

  fireEvent.change(field, { target: { value: query } });

  return field;
}

/** Lets the next search give answers when the test does: the function returned gives the next one. */
function answerNextSearch(count = 1): (answer: SearchAnswer) => Promise<void> {
  const answers = Array.from({ length: count }, () => Promise.withResolvers<SearchAnswer>());
  const due = answers.values();

  vi.mocked(searchSites).mockReturnValueOnce(answering(...answers.map(({ promise }) => promise)));

  return (answer) =>
    act(async () => {
      due.next().value?.resolve(answer);
    });
}

/** Whether Enter on `button` is left to the browser, which then presses it. */
function leavesEnterTo(button: HTMLElement): boolean {
  button.focus();

  return fireEvent.keyDown(button, { key: "Enter" });
}

describe("CommandPalette", () => {
  it("searches this site's docs, shows its scope and names the keys in a footer row", () => {
    renderInSite(<CommandPalette />);
    act(() => {
      openOverlay("search");
    });

    const dialog = screen.getByRole("dialog", { name: "Search components" });

    expect(screen.getByRole("combobox", { name: "Search components" })).toBeDefined();
    // jsdom is not an Apple platform, so the shortcut reads Ctrl K.
    expect(dialog.textContent).toContain("↑↓Move↵OpenEscCloseCtrl KOpen or close");
    expect(screen.getByRole("option", { name: /Confirm a destructive action/ }).textContent).toContain(
      "Guides · How-to",
    );
  });

  it("prepares the search as soon as it opens, before anything is typed", () => {
    vi.mocked(prepareSearch).mockClear();
    renderInSite(<CommandPalette />, { config: UI_SITE });
    expect(prepareSearch).not.toHaveBeenCalled();

    act(() => {
      openOverlay("search");
    });
    expect(vi.mocked(prepareSearch).mock.calls).toEqual([["ui", "en"]]);
  });

  it("says beside its list, not in it, that the index loads and that nothing was found", async () => {
    const answer = answerNextSearch(2);

    openWith("zzz");

    const list = screen.getByRole("listbox");
    const loading = "Loading the search index";

    expect(list.getAttribute("aria-busy")).toBe("true");
    expect([...list.querySelectorAll("p")].every((line) => line.closest("[aria-hidden=true]"))).toBe(true);
    expect(screen.getByRole("status").textContent).toBe(loading);

    // This site has nothing, but the others may.
    await answer({ hits: [], status: "loading" });
    expect(screen.getByRole("status").textContent).toBe(loading);
    expect(screen.queryByText("Try another word.")).toBeNull();

    await answer({ hits: [], status: "done" });
    expect(list.textContent).toBe("");
    expect(screen.getByText("Try another word.")).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("No results for “zzz”");
  });

  it("lists what one site found while the others still search, and keeps the row that is chosen", async () => {
    const answer = answerNextSearch(2);
    const field = openWith("zzz");
    const list = screen.getByRole("listbox");
    const second = { ...HIT, path: "/guides/how-to/scope", title: "Pick a scope" };
    const third = { ...HIT, path: "/", site: "tv", title: "Variants", url: "https://tv.codefastlabs.com" };
    const hits = [HIT, { ...second, url: "https://di.codefastlabs.com/guides/how-to/scope" }];

    await answer({ hits, status: "loading" });
    expect(list.getAttribute("aria-busy")).toBe("false");
    expect(list.textContent).toContain("Loading the search index");
    expect(screen.getByRole("status").textContent).toBe("2 results");

    fireEvent.keyDown(field, { key: "ArrowDown" });
    await answer({ hits: [...hits, third], status: "done" });
    expect(list.textContent).not.toContain("Loading the search index");
    expect(screen.getByRole("status").textContent).toBe("3 results");
    expect(screen.getByRole("option", { selected: true }).textContent).toContain("Pick a scope");
  });

  it("highlights the first result of a pasted word, not the row that led the list before it", async () => {
    const answer = answerNextSearch();

    openWith("zzz", { config: HUB_SITE });
    expect(screen.queryByRole("option")).toBeNull();

    const other = { ...HIT, path: "/", site: "ui", title: "Components", url: "https://ui.codefastlabs.com" };

    await answer({ hits: [HIT, other], status: "done" });
    expect(screen.getAllByRole("option")).toHaveLength(2);
    expect(screen.getByRole("option", { selected: true }).textContent).toContain("Bind a service");
  });

  it("ends the search of a query that another takes the place of", () => {
    vi.mocked(searchSites).mockClear();

    const field = openWith("scop");

    fireEvent.change(field, { target: { value: "scope" } });

    const searches = vi.mocked(searchSites).mock.calls.map(([{ query, signal }]) => [query, signal.aborted]);

    expect(searches).toEqual([
      ["scop", true],
      ["scope", false],
    ]);
  });

  // The router goes to an address only once.
  it.each(["mouse", "finger"] as const)(
    "leaves a heading of the open page to the browser, as one step in the history, picked with a %s",
    async (pointer) => {
      const { length } = globalThis.history;

      stubPointer(pointer);
      openWith("trigger", { at: CONFIRM });

      const { promise: arrival, resolve: arrive } = Promise.withResolvers<void>();

      globalThis.addEventListener("popstate", () => arrive(), { once: true });
      fireEvent.click(screen.getByRole("option", { name: /Wrap the trigger/ }));

      expect(globalThis.location.hash).toBe("#wrap-the-trigger");
      expect(globalThis.history).toHaveLength(length + 1);
      expect(screen.queryByRole("dialog")).toBeNull();
      // It closes what is open, which would be the palette of the next test.
      await arrival;
      globalThis.history.replaceState(null, "", "/");
    },
  );

  it.each([
    ["mouse", "assign"],
    ["finger", "replace"],
  ] as const)("opens a page of another site as one step too, picked with a %s", async (pointer, method) => {
    const answer = answerNextSearch();
    const load = vi.fn<(address: string) => void>();

    stubPointer(pointer);
    vi.stubGlobal("location", { href: globalThis.location.href, [method]: load });
    openWith("destructive");
    await answer({ hits: [HIT], status: "done" });
    fireEvent.click(screen.getByRole("option", { name: /Bind a service/ }));

    expect(load.mock.calls).toEqual([[HIT.url]]);
  });

  it("opens and closes by its key", () => {
    renderInSite(<CommandPalette />);

    const press = (): boolean => fireEvent.keyDown(document.body, { ctrlKey: true, key: "k" });

    press();
    expect(screen.getByRole("dialog")).toBeDefined();
    press();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes by Enter on its close button, and opens no result", () => {
    openWith("destructive");

    const close = screen.getByRole("button", { name: "Close search" });

    expect(leavesEnterTo(close)).toBe(true);
    expect(screen.getByRole("dialog")).toBeDefined();

    fireEvent.click(close);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("tries a failed index again by Enter, says so at once and gives the focus to the field", async () => {
    const fail = answerNextSearch();
    const field = openWith("destructive");

    await fail({ hits: [HIT], status: "failed" });
    expect(screen.getByRole("status").textContent).toBe("The search index did not load");
    expect(screen.getByRole("option", { name: /Bind a service/ })).toBeDefined();

    const answer = answerNextSearch();
    const again = screen.getByRole("button", { name: "Try again" });

    expect(leavesEnterTo(again)).toBe(true);
    fireEvent.click(again);
    expect(screen.getByRole("status").textContent).toBe("Loading the search index");
    expect(document.activeElement).toBe(field);

    await answer({ hits: [HIT], status: "done" });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("option", { name: /Bind a service/ })).toBeDefined();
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
      openOverlay("search");
    });

    const title = screen.getByText("Xác nhận một hành động phá hủy");

    expect(title.closest("[role=option]")?.textContent).toContain("Hướng dẫn · Cách làm");
    expect(title.lang).toBe("");

    unmount();
    renderInSite(inLanguage(inVietnamese({ lang: "en" })));
    act(() => {
      openOverlay("search");
    });

    expect(screen.getByText("Confirm a destructive action").lang).toBe("en");
    expect(screen.getByText("Hướng dẫn · Cách làm").lang).toBe("");
  });
});
