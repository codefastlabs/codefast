import type { IndexAddress, SiteIndexes } from "#search/site-index";

/** The clients of Pagefind a browser can load, by the order in which it does so, and what they are asked for. */
const pagefind = vi.hoisted(() => {
  const createInstance = vi.fn<(client: string, folder: string) => { load?: () => Promise<unknown> } | undefined>();
  const client = (name: string) => ({
    createInstance: ({ basePath }: { basePath: string }) => {
      const { load = async () => undefined } = createInstance(name, basePath) ?? {};

      return { filters: load, search: async (query: string) => ({ results: [`${query} in ${basePath}`] }) };
    },
  });

  return { client, createInstance };
});

vi.mock("/pagefind/pagefind.js", () => pagefind.client("English"));
vi.mock("/pagefind/pagefind.js?start=2", () => pagefind.client("English, started again"));
vi.mock("/pagefind/vi/pagefind.js", () => pagefind.client("Vietnamese"));

/** The entry files the sites serve, by address. */
let entries: Record<string, { readonly hash: string; readonly page_count: number }> = {};
let siteIndexes: SiteIndexes;

const OWN: IndexAddress = { currentSite: "di", language: "en", site: "di" };
const OTHER: IndexAddress = { currentSite: "di", language: "en", site: "ui" };
const TRANSLATED: IndexAddress = { currentSite: "di", language: "vi", site: "di" };

const OTHER_FOLDER = "https://ui.codefastlabs.com/pagefind/";

beforeEach(async () => {
  entries = {
    "/pagefind/": { hash: "en_1", page_count: 53 },
    "/pagefind/vi/": { hash: "vi_1", page_count: 4 },
    [OTHER_FOLDER]: { hash: "en_2", page_count: 158 },
  };
  pagefind.createInstance.mockReset();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const entry = entries[url.replace("pagefind-entry.json", "")];

      return Response.json({ languages: entry === undefined ? {} : { en: entry } });
    }),
  );

  // Every page starts with no index open.
  vi.resetModules();
  ({ siteIndexes } = await import("#search/site-index"));
});

afterEach(() => {
  vi.unstubAllGlobals();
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

  it("runs the indexes of a language in a client of that language", async () => {
    await Promise.all([TRANSLATED, OWN, OTHER].map(async (address) => siteIndexes.open(address)));

    expect(new Set(pagefind.createInstance.mock.calls.map((call) => call.join(": ")))).toEqual(
      new Set(["English: /pagefind/", `English: ${OTHER_FOLDER}`, "Vietnamese: /pagefind/vi/"]),
    );
  });

  it("starts the index of another site once that of this one has loaded, and connects to the site before", async () => {
    const { promise: loaded, resolve: load } = Promise.withResolvers<void>();

    pagefind.createInstance.mockReturnValueOnce({ load: () => loaded });

    const index = siteIndexes.open(OTHER);

    await vi.waitFor(() => {
      expect(pagefind.createInstance).toHaveBeenCalled();
    });
    expect(pagefind.createInstance.mock.calls).toEqual([["English", "/pagefind/"]]);
    expect(fetch).toHaveBeenCalledWith(`${OTHER_FOLDER}pagefind-entry.json`, { cache: "no-store" });

    load();
    await index;
    expect(pagefind.createInstance.mock.calls.at(-1)).toEqual(["English", OTHER_FOLDER]);
  });

  it("loads an index once, and anew after it was let go of", async () => {
    const first = await siteIndexes.open(OTHER);

    expect(await siteIndexes.open(OTHER)).toBe(first);
    expect(pagefind.createInstance).toHaveBeenCalledTimes(2);

    siteIndexes.close(OTHER);
    expect(await siteIndexes.open(OTHER)).not.toBe(first);
    expect(pagefind.createInstance.mock.calls.at(-1)).toEqual(["English", OTHER_FOLDER]);
  });

  it("starts a client of its own each time the index of this site is loaded, for the others to join", async () => {
    pagefind.createInstance.mockReturnValueOnce({ load: () => Promise.reject(new Error("offline")) });
    await expect(siteIndexes.open(OWN)).rejects.toThrow("offline");

    siteIndexes.close(OWN);
    await siteIndexes.open(OTHER);
    expect(pagefind.createInstance.mock.calls).toEqual([
      ["English", "/pagefind/"],
      ["English, started again", "/pagefind/"],
      ["English, started again", OTHER_FOLDER],
    ]);
  });

  it("tells an index from the one of a later deploy", async () => {
    const index = await siteIndexes.open(OWN);

    expect(await index.isServed()).toBe(true);

    entries["/pagefind/"] = { hash: "en_3", page_count: 54 };
    expect(await index.isServed()).toBe(false);
  });

  it("fails where a site serves no index, and where that of this site does not load", async () => {
    delete entries[OTHER_FOLDER];
    await expect(siteIndexes.open(OTHER)).rejects.toThrow(OTHER_FOLDER);

    entries = { [OTHER_FOLDER]: { hash: "en_2", page_count: 158 } };
    siteIndexes.close(OTHER);
    siteIndexes.close(OWN);
    await expect(siteIndexes.open(OTHER)).rejects.toThrow("No index in /pagefind/");
  });
});
