import type { DocsManifest, ManifestPage } from "@internal/docs-content/manifest";
import { isNotFound } from "@tanstack/react-router";

import type { LanguageDocs } from "#data/page-loader";
import { ENGLISH_DOCS, translatedDocs } from "#data/page-loader";
import { en } from "#messages/en";
import type { Messages } from "#messages/table";
import { vi as vietnamese } from "#messages/vi";
import { loadComponentPage, loadPage, pageRouteHead } from "#routes/page-route";

const { BOX, FIRST, manifestOf } = vi.hoisted(() => {
  const page = (slug: string, title: string): ManifestPage => ({
    demos: [],
    description: "What it is.",
    section: [],
    slug,
    sourcePath: `en/${slug}`,
    title,
    url: `/${slug}`,
  });

  return {
    BOX: page("components/layout/box", "Box"),
    FIRST: page("first", "First"),
    manifestOf: (pages: ReadonlyArray<ManifestPage>): DocsManifest => ({ headings: {}, pages, tree: [] }),
  };
});

vi.mock("virtual:docs-content/pages", () => {
  const body = (text: string) => () => Promise.resolve({ default: () => text, toc: [] });

  return {
    demos: {},
    manifest: manifestOf([{ ...FIRST, translations: ["vi"] }, BOX]),
    pages: { [BOX.slug]: body("Box"), [FIRST.slug]: body("First") },
  };
});

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: null,
  apiPages: { box: () => Promise.resolve({ default: {} }) },
}));

/** The same pages in Vietnamese, the first alone translated. */
const VIETNAMESE_DOCS: LanguageDocs = translatedDocs({
  manifest: manifestOf([
    { ...FIRST, title: "Đầu tiên", translations: ["vi"] },
    { ...BOX, lang: "en" },
  ]),
  pages: { [FIRST.slug]: () => Promise.resolve({ default: () => "Đầu tiên", toc: [] }) },
});

function load(pathname: string, docs: LanguageDocs = ENGLISH_DOCS): ReturnType<typeof loadPage> {
  return loadPage({ context: { docs }, location: { pathname } });
}

/** The canonical path of a page's head, and the paths its other languages are at. */
async function addressesOf(pathname: string, docs: LanguageDocs, messages: Messages): Promise<Array<string>> {
  const loaderData = await load(pathname, docs);
  const { links = [] } = pageRouteHead("ui")({ loaderData, match: { context: { messages } } });

  return links.map(({ href }) => new URL(href).pathname);
}

describe("loadPage", () => {
  it("finds the page at the path, with or without a slash at its end, in the language of the docs", async () => {
    expect((await load("/first")).page.title).toBe("First");
    expect((await load("/first/")).page.title).toBe("First");
    expect((await load("/first", VIETNAMESE_DOCS)).page.title).toBe("Đầu tiên");
  });

  it("answers a path with no page by the 404", async () => {
    await expect(load("/nowhere")).rejects.toSatisfy(isNotFound);
  });
});

describe("loadComponentPage", () => {
  it("asks for both the page and the API page it shares its slug with", async () => {
    const context = { docs: ENGLISH_DOCS };

    expect((await loadComponentPage({ context, location: { pathname: BOX.url } })).page).toEqual(BOX);
    await expect(loadComponentPage({ context, location: { pathname: FIRST.url } })).rejects.toSatisfy(isNotFound);
  });
});

describe("translatedDocs", () => {
  it("reads a page with no translation from the English pages' own cache, so its body never waits twice", async () => {
    expect(VIETNAMESE_DOCS.pageModule(BOX.slug)).toBe(ENGLISH_DOCS.pageModule(BOX.slug));
    expect(VIETNAMESE_DOCS.pageModule(FIRST.slug)).not.toBe(ENGLISH_DOCS.pageModule(FIRST.slug));
    expect(VIETNAMESE_DOCS.pageModule(FIRST.slug)).toBe(VIETNAMESE_DOCS.pageModule(FIRST.slug));
  });
});

describe("pageRouteHead", () => {
  it("gives a translated page its own address, and one left in English the English address", async () => {
    expect(await addressesOf("/first", ENGLISH_DOCS, en)).toEqual(["/first", "/first", "/vi/first", "/first"]);
    expect(await addressesOf("/first", VIETNAMESE_DOCS, vietnamese)).toEqual([
      "/vi/first",
      "/first",
      "/vi/first",
      "/first",
    ]);
    expect(await addressesOf(BOX.url, VIETNAMESE_DOCS, vietnamese)).toEqual([BOX.url]);
  });

  it("gives a 404 no head of its own", () => {
    expect(pageRouteHead("ui")({ match: { context: { messages: en } } })).toEqual({});
  });
});
