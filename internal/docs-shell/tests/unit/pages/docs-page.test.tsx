import type { ManifestPage } from "@internal/docs-content/manifest";
import { act, cleanup, screen, within } from "@testing-library/react";

import { DocsContext } from "#data/docs-context";
import { ENGLISH_DOCS, translatedDocs } from "#data/page-loader";
import { MessagesContext } from "#messages/context";
import { vi as vietnamese } from "#messages/vi";
import { DocsPage } from "#pages/docs-page";
import { CopyButton } from "#parts/code/copy-button";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("#frame/page-actions", () => ({ PageActions: () => <button type="button">Copy page</button> }));

const { INDEX, PAGE, PAGES } = vi.hoisted(() => {
  const page = (name: string, title: string): ManifestPage => ({
    demos: [],
    description: "Run track() once.",
    lead: "Run `track()` once.",
    section: ["Guides", "How-to guides"],
    slug: "page",
    sourcePath: `en/guides/how-to/${name}`,
    title,
    url: `/guides/how-to/${name}`,
  });
  const middle = page("page", "A page");

  return {
    INDEX: { ...middle, section: [], sourcePath: "en/guides/index", title: "Guides", url: "/guides" },
    PAGE: middle,
    PAGES: [page("before", "Before"), middle, page("after", "After")],
  };
});

vi.mock("virtual:docs-content/pages", () => ({
  demos: {},
  manifest: { pages: PAGES, tree: [] },
  pages: {
    page: () =>
      Promise.resolve({
        default: () => (
          <>
            <h2 id="why">Why</h2>
            <p>The body</p>
            <CopyButton text="code" />
          </>
        ),
        toc: [{ depth: 2, id: "why", title: "Why" }],
      }),
  },
}));

async function renderPage(page: ManifestPage): Promise<void> {
  await ENGLISH_DOCS.pageModule("page").load();
  await act(async () => {
    renderInSite(<DocsPage page={page} />);
  });
}

afterEach(() => {
  cleanup();
});

describe("DocsPage", () => {
  it("draws the code its lead names, and offers the page's actions, source and neighbours", async () => {
    await renderPage(PAGE);

    const article = within(screen.getByRole("article"));

    expect(article.getByRole("heading", { level: 1 }).textContent).toBe("A page");
    expect(article.getByText("How-to guide")).toBeDefined();
    expect(article.getByText("track()").tagName).toBe("CODE");
    expect(article.getByRole("button", { name: "Copy page" })).toBeDefined();
    expect(article.getByText("The body")).toBeDefined();
    expect(article.getByRole("link", { name: /page\.mdx/ }).getAttribute("href")).toContain(
      "/packages/ui/docs/en/guides/how-to/page.mdx",
    );
    expect(
      within(article.getByRole("navigation", { name: "Pager" }))
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/guides/how-to/before", "/guides/how-to/after"]);
  });

  it("gives a section's index its title, lead and body alone", async () => {
    await renderPage(INDEX);

    const article = within(screen.getByRole("article"));

    expect(article.getByRole("heading", { level: 1 }).textContent).toBe("Guides");
    expect(article.getByText("The body")).toBeDefined();
    expect(article.queryByRole("button", { name: "Copy page" })).toBeNull();
    expect(article.queryByRole("link", { name: /\.mdx/ })).toBeNull();
    expect(article.queryByRole("navigation", { name: "Pager" })).toBeNull();
  });
});

describe("DocsPage with no translation yet", () => {
  /** The language an element's text is marked with, whichever element holds the mark. */
  const langOf = (element: Element | null): string | null | undefined =>
    element?.closest("[lang]")?.getAttribute("lang");

  beforeEach(async () => {
    const english = { ...PAGE, lang: "en", section: ["Hướng dẫn", "Hướng dẫn cách làm"] };
    const docs = translatedDocs({
      manifest: {
        headings: {},
        pages: [
          { ...english, title: "Before", url: "/guides/how-to/before" },
          english,
          { ...english, lang: undefined, title: "Sau", url: "/guides/how-to/after" },
        ],
        tree: [],
      },
      pages: {},
    });

    await docs.pageModule("page").load();
    await act(async () => {
      renderInSite(
        <MessagesContext value={vietnamese}>
          <DocsContext value={docs}>
            <DocsPage page={english} />
          </DocsContext>
        </MessagesContext>,
        { at: PAGE.url },
      );
    });
  });

  it("says so before its title, and links the English page at an address of its own", () => {
    const note = screen.getByRole("note");
    const title = screen.getByRole("heading", { level: 1 });

    expect(note.textContent).toContain("Trang này chưa có bản tiếng Việt");
    expect(note.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(within(note).getByRole("link", { name: "Mở trang tiếng Anh" }).getAttribute("href")).toBe(PAGE.url);
    expect(within(note).getByRole("link").getAttribute("hreflang")).toBe("en");
  });

  it("marks its text as English and keeps the shell around it in the reader's language", () => {
    const article = within(screen.getByRole("article"));

    expect(langOf(article.getByRole("heading", { level: 1 }))).toBe("en");
    expect(langOf(article.getByText("track()"))).toBe("en");
    expect(langOf(article.getByText("The body"))).toBe("en");
    expect(langOf(article.getByText("A page", { selector: "[aria-current=page]" }))).toBe("en");
    expect(langOf(screen.getAllByRole("link", { name: "Why" })[0] ?? null)).toBe("en");

    // Only the test's page has no <html> around it, so what is not marked is in the shell's language.
    expect(langOf(article.getByText("Hướng dẫn cách làm", { selector: "p" }))).toBeUndefined();
    expect(langOf(article.getAllByText("Hướng dẫn")[0] ?? null)).toBeUndefined();
  });

  it("speaks English in its body too, down to the label of a button", () => {
    const copy = screen.getByRole("button", { name: "Copy code" });

    expect(langOf(copy)).toBe("en");
    expect(screen.queryByRole("button", { name: "Sao chép mã" })).toBeNull();
  });

  it("names each neighbour in the language it is written in", () => {
    const pager = within(screen.getByRole("navigation", { name: vietnamese.page.pager }));

    expect(langOf(pager.getByText("Before"))).toBe("en");
    expect(langOf(pager.getByText("Sau"))).toBeUndefined();
  });
});
