import { AppearanceProvider } from "@codefast/theme";
import type { DocsManifest } from "@internal/docs-content/manifest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { LanguageMenu } from "#frame/language-control";
import { MobileMenu } from "#frame/mobile-menu";
import { MessagesContext } from "#messages/context";
import { en } from "#messages/en";
import type { Messages } from "#messages/table";
import { vi as vietnamese } from "#messages/vi";
import { APPEARANCE_STORAGE } from "#privacy/preferences";
import type { SiteConfig } from "#site/site-config";
import { stubPointer } from "#tests/unit/support/pointer";
import { renderInSite, UI_SITE } from "#tests/unit/support/site";

vi.mock("virtual:docs-shell/languages", () => ({ languages: { ui: ["vi"] } }));

vi.mock("virtual:docs-content/pages", (): { demos: object; manifest: DocsManifest; pages: object } => {
  const page = { demos: [], description: "", section: [], sourcePath: "" };

  return {
    demos: {},
    manifest: {
      headings: {},
      pages: [
        { ...page, slug: "guides/first", title: "First", translations: ["vi"], url: "/guides/first" },
        { ...page, slug: "guides/second", title: "Second", url: "/guides/second" },
      ],
      tree: [],
    },
    pages: {},
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Opens `at` with the shell in the words of `messages`. */
function open(children: ReactNode, at: string, messages: Messages = en, config: SiteConfig = UI_SITE): void {
  renderInSite(<MessagesContext value={messages}>{children}</MessagesContext>, { at, config });
}

/** Opens the menu of the org bar, and gives its languages. */
function openMenu(name: string): Array<HTMLElement> {
  fireEvent.keyDown(screen.getByRole("button", { name }), { key: "Enter" });

  return screen.getAllByRole("menuitemradio");
}

describe("LanguageMenu", () => {
  it("draws nothing on a site in English alone", () => {
    open(<LanguageMenu />, "/", en, { ...UI_SITE, id: "tv" });

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("names the language of the page, and lists each language by its own name with English first", () => {
    open(<LanguageMenu />, "/guides/first", vietnamese);
    const items = openMenu("Ngôn ngữ: Tiếng Việt, VI");

    expect(items.map((item) => [item.textContent, item.lang, item.getAttribute("aria-checked")])).toEqual([
      ["English", "en", "false"],
      ["Tiếng Việt", "vi", "true"],
    ]);
  });

  it.each([
    ["a page that waits for its translation", "/guides/second", ["English", "Tiếng ViệtNot translated yet"]],
    ["a translated page", "/guides/first", ["English", "Tiếng Việt"]],
    ["a page of the API reference, which no one translates", "/api/button", ["English", "Tiếng Việt"]],
  ])("says what waits for its translation on %s", (_page, at, names) => {
    open(<LanguageMenu />, at);
    const items = openMenu("Language: English, EN");

    expect(items.map((item) => item.textContent)).toEqual(names);
    expect(screen.queryByText("Not translated yet")?.lang ?? "en").toBe("en");
  });

  it("leaves it to the note to say that the open language has no text of the page", () => {
    open(<LanguageMenu />, "/guides/second", vietnamese);

    expect(openMenu("Ngôn ngữ: Tiếng Việt, VI").map((item) => item.textContent)).toEqual(["English", "Tiếng Việt"]);
  });

  it("opens the same section of the same page in the language that is picked, and nothing for the open one", () => {
    const assign = vi.fn<(address: string) => void>();

    vi.stubGlobal("location", { assign });
    open(<LanguageMenu />, "/guides/first?q=a#top");
    fireEvent.click(openMenu("Language: English, EN")[0] as HTMLElement);
    expect(assign).not.toHaveBeenCalled();

    fireEvent.click(openMenu("Language: English, EN")[1] as HTMLElement);
    expect(assign.mock.calls).toEqual([["/vi/guides/first?q=a#top"]]);
  });

  it("gives its step in the history to that page, on a touch screen", () => {
    const { href } = globalThis.location;
    const replace = vi.fn<(address: string) => void>();

    stubPointer("finger");
    vi.stubGlobal("location", { href, replace });
    open(<LanguageMenu />, "/guides/first");
    fireEvent.click(openMenu("Language: English, EN")[1] as HTMLElement);

    expect(replace.mock.calls).toEqual([[new URL("/vi/guides/first", href).href]]);
  });
});

describe("the languages in the menu sheet", () => {
  function openSheet(messages: Messages = en, config?: SiteConfig): HTMLElement {
    open(
      <AppearanceProvider storage={APPEARANCE_STORAGE}>
        <MobileMenu />
      </AppearanceProvider>,
      "/guides/second",
      messages,
      config,
    );
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));

    return screen.getByRole("dialog", { name: "Menu" });
  }

  it("have no row on a site in English alone", () => {
    const sheet = openSheet(en, { ...UI_SITE, id: "tv" });

    expect(within(sheet).queryByRole("button", { name: /Language/ })).toBeNull();
  });

  it("take the menu's place with the heading focused, and give the row its focus back", () => {
    const sheet = openSheet();

    fireEvent.click(within(sheet).getByRole("button", { name: "Language English" }));
    expect(document.activeElement).toBe(within(sheet).getByRole("heading", { name: "Language" }));
    expect(within(sheet).queryByRole("navigation", { name: "Main" })).toBeNull();

    fireEvent.click(within(sheet).getByRole("button", { name: "Back to menu" }));
    expect(document.activeElement).toBe(within(sheet).getByRole("button", { name: "Language English" }));
    expect(within(sheet).getByRole("navigation", { name: "Main" })).toBeDefined();
  });

  it("are links to the page in each language, the open one marked", () => {
    const sheet = openSheet(vietnamese);

    fireEvent.click(within(sheet).getByRole("button", { name: "Ngôn ngữ Tiếng Việt" }));
    const links = within(within(sheet).getByRole("navigation", { name: "Ngôn ngữ" })).getAllByRole("link");

    expect(
      links.map((link) => [link.textContent, link.lang, link.getAttribute("href"), link.getAttribute("aria-current")]),
    ).toEqual([
      ["English", "en", "/guides/second", null],
      ["Tiếng Việt", "vi", "/vi/guides/second", "page"],
    ]);
  });

  it("close the sheet when one is picked, and load nothing for the open one", () => {
    const sheet = openSheet();

    fireEvent.click(within(sheet).getByRole("button", { name: "Language English" }));

    expect(fireEvent.click(within(sheet).getByRole("link", { name: "English" }))).toBe(false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("make way for the menu when the sheet is opened again", () => {
    const sheet = openSheet();

    fireEvent.click(within(sheet).getByRole("button", { name: "Language English" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Close menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));

    expect(within(screen.getByRole("dialog")).getByRole("navigation", { name: "Main" })).toBeDefined();
  });
});
