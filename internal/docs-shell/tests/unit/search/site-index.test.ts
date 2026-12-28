import type { IndexAddress } from "#search/site-index";
import { siteIndexes } from "#search/site-index";

const createInstance = vi.hoisted(() => vi.fn());

vi.mock("/pagefind/pagefind.js", () => ({ createInstance }));

/** The entry files the sites serve, by address. */
let entries: Record<string, { readonly hash: string; readonly page_count: number }> = {};

const OWN: IndexAddress = { currentSite: "di", language: "en", site: "di" };
const OTHER: IndexAddress = { currentSite: "di", language: "en", site: "ui" };
const TRANSLATED: IndexAddress = { currentSite: "di", language: "vi", site: "di" };

const OTHER_FOLDER = "https://ui.codefastlabs.com/pagefind/";

beforeEach(() => {
  entries = {
    "/pagefind/": { hash: "en_1", page_count: 53 },
    "/pagefind/vi/": { hash: "vi_1", page_count: 4 },
    [OTHER_FOLDER]: { hash: "en_2", page_count: 158 },
  };
  createInstance.mockImplementation(({ basePath }: { basePath: string }) => ({
    search: async (query: string) => ({ results: [`${query} in ${basePath}`] }),
  }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const entry = entries[url.replace("pagefind-entry.json", "")];

      return Response.json({ languages: entry === undefined ? {} : { en: entry } });
    }),
  );
});

afterEach(() => {
  for (const address of [OWN, OTHER, TRANSLATED]) {
    siteIndexes.close(address);
  }

  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("siteIndexes", () => {
  it("opens the index of each site and language in a folder of its own", async () => {
    const indexes = await Promise.all([OWN, TRANSLATED, OTHER].map(async (address) => siteIndexes.open(address)));

    expect(indexes.map(({ pages }) => pages)).toEqual([53, 4, 158]);
    expect(await Promise.all(indexes.map(async (index) => index.search("scope")))).toEqual([
      ["scope in /pagefind/"],
      ["scope in /pagefind/vi/"],
      [`scope in ${OTHER_FOLDER}`],
    ]);
  });

  it("loads an index once, and anew after it was let go of", async () => {
    expect(siteIndexes.isOpen(OTHER)).toBe(false);

    const first = siteIndexes.open(OTHER);

    expect(siteIndexes.isOpen(OTHER)).toBe(true);
    expect(await siteIndexes.open(OTHER)).toBe(await first);
    expect(createInstance.mock.calls).toEqual([[{ basePath: OTHER_FOLDER }]]);

    siteIndexes.close(OTHER);
    expect(siteIndexes.isOpen(OTHER)).toBe(false);
    expect(await siteIndexes.open(OTHER)).not.toBe(await first);
  });

  it("tells an index from the one of a later deploy", async () => {
    const index = await siteIndexes.open(OWN);

    expect(await index.isServed()).toBe(true);

    entries["/pagefind/"] = { hash: "en_3", page_count: 54 };
    expect(await index.isServed()).toBe(false);
  });

  it("fails where a site serves no index", async () => {
    entries = {};

    await expect(siteIndexes.open(OTHER)).rejects.toThrow(OTHER_FOLDER);
  });
});
