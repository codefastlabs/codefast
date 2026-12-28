import type { SiteLanguage } from "#messages/languages";
import type { SearchAnswer } from "#search/search";
import { pagePath, prepareSearch, searchSites, toSearchHits } from "#search/search";
import type { IndexAddress, SiteIndex, SiteIndexes } from "#search/site-index";
import type { SiteId } from "#site/site-origin";

// React connects to a site only where its client is loaded, as on every page.
import "react-dom/client";

vi.mock("virtual:docs-shell/languages", () => ({ languages: { di: ["vi"], hub: ["vi"] } }));

describe("pagePath", () => {
  it("writes Pagefind's directory URLs the way the manifest does", () => {
    expect(pagePath("/")).toBe("/");
    expect(pagePath("/index.html")).toBe("/");
    expect(pagePath("/guides/how-to/first/")).toBe("/guides/how-to/first");
    expect(pagePath("/guides/how-to/first/index.html")).toBe("/guides/how-to/first");
    expect(pagePath("/guides/how-to/first")).toBe("/guides/how-to/first");
  });

  it("leaves out the origin of another site's page", () => {
    expect(pagePath("https://ui.codefastlabs.com/guides/")).toBe("/guides");
    expect(pagePath("https://ui.codefastlabs.com/")).toBe("/");
  });
});

describe("toSearchHits", () => {
  it("lists a page once whatever its trailing slash, labelled with its site's short name", () => {
    const hits = toSearchHits(
      [
        { meta: { site: "ui", title: "First" }, url: "/guides/first/" },
        { meta: { site: "ui", title: "First" }, url: "/guides/first" },
        { meta: { site: "hub", title: "Privacy" }, url: "https://codefastlabs.com/privacy/" },
        { meta: {}, url: "/untitled/" },
      ],
      "ui",
      "en",
    );

    expect(hits).toEqual([
      { path: "/guides/first", site: "ui", title: "First", url: "/guides/first" },
      { path: "/privacy", site: "codefastlabs.com", title: "Privacy", url: "https://codefastlabs.com/privacy" },
      { path: "/untitled", site: "ui", title: "/untitled", url: "/untitled" },
    ]);
  });

  it("lists a translated page once, by its translated title, whichever index found it", () => {
    const translated = { meta: { site: "di", title: "Container đầu tiên" }, url: "/vi/guides/first/" };
    const english = {
      meta: { site: "di", title: "First container", title_vi: "Container đầu tiên" },
      url: "/guides/first/",
    };
    const hit = { path: "/guides/first", site: "di", title: "Container đầu tiên", url: "/guides/first" };

    expect(toSearchHits([translated, english], "di", "vi")).toEqual([hit]);
    expect(toSearchHits([english], "di", "vi")).toEqual([hit]);
  });

  it("marks the title of a page that is still in English", () => {
    expect(toSearchHits([{ meta: { site: "di", title: "Scopes" }, url: "/guides/scopes/" }], "di", "vi")).toEqual([
      { path: "/guides/scopes", site: "di", title: "Scopes", titleLang: "en", url: "/guides/scopes" },
    ]);
  });

  it("opens a page of another site in the reader's language where that site ships it", () => {
    const urls = toSearchHits(
      [
        { meta: { site: "di", title: "Scopes" }, url: "https://di.codefastlabs.com/guides/scopes/" },
        { meta: { site: "hub", title: "Quyền riêng tư" }, url: "https://codefastlabs.com/vi/privacy/" },
        { meta: { site: "hub", title: "Codefast" }, url: "https://codefastlabs.com/" },
        { meta: { site: "ui", title: "Select" }, url: "https://ui.codefastlabs.com/api/select/" },
      ],
      "tv",
      "vi",
    ).map((hit) => hit.url);

    expect(urls).toEqual([
      "https://di.codefastlabs.com/vi/guides/scopes",
      "https://codefastlabs.com/vi/privacy",
      "https://codefastlabs.com/vi",
      "https://ui.codefastlabs.com/api/select",
    ]);
  });
});

/** A page of an index: its title, how well it matches, and the word it has that the query matched. */
interface PageFound {
  readonly matched?: string;
  readonly score?: number;
  readonly title: string;
}

/** What the index of a site finds for any query. */
interface SiteFinds {
  /** How long the site takes to answer; it answers at once where a test says nothing. */
  readonly after?: number | "fails" | "never";
  readonly found: ReadonlyArray<PageFound>;
  /** How many pages the site has. */
  readonly of?: number;
}

type Finds = Partial<Record<SiteLanguage, Partial<Record<SiteId, SiteFinds>>>>;

/** An answer of a search, by the titles it lists and how long after the query it came. */
interface TimedAnswer {
  readonly at: number;
  readonly status: SearchAnswer["status"];
  readonly titles: ReadonlyArray<string>;
}

/** Titles of pages, numbered from the best down. */
function numbered(name: string, count: number): ReadonlyArray<string> {
  return Array.from({ length: count }, (_, position) => `${name}-${String(position)}`);
}

/** Pages that hold the word every test asks for. */
function pages(...titles: ReadonlyArray<string>): SiteFinds {
  return { found: titles.map((title) => ({ title })) };
}

/** The indexes of sites that find these pages. A site without any here answers at once that it has none. */
function indexesOf(finds: Finds): SiteIndexes {
  return {
    close: () => undefined,
    isOpen: () => false,
    open: async ({ language, site }) => {
      const { after = 0, found, of = 100 } = finds[language]?.[site] ?? { found: [] };

      await new Promise<void>((resolve, reject) => {
        if (after === "fails") {
          reject(new Error("offline"));
        } else if (after !== "never") {
          setTimeout(resolve, after);
        }
      });

      return {
        isServed: async () => true,
        pages: of,
        search: async (query) =>
          query.startsWith('"')
            ? []
            : found.map(({ matched = "container", score = 1, title }) => ({
                data: async () => ({ content: matched, locations: [0], meta: { site, title }, url: `/${title}/` }),
                score,
              })),
      };
    },
  };
}

/** Searches for `container` from a site, and gives every answer in the order they come. */
async function answersFrom(
  currentSite: SiteId,
  finds: Finds,
  { language = "en", query = "container" }: { language?: SiteLanguage | undefined; query?: string } = {},
): Promise<ReadonlyArray<TimedAnswer>> {
  const began = Date.now();
  const answers: Array<TimedAnswer> = [];
  const { signal } = new AbortController();

  async function search(): Promise<void> {
    for await (const { hits, status } of searchSites({ currentSite, language, query, signal }, indexesOf(finds))) {
      answers.push({ at: Date.now() - began, status, titles: hits.map((hit) => hit.title) });
    }
  }

  const done = search();

  await vi.runAllTimersAsync();
  await done;

  return answers;
}

/** The titles a search for `container` lists in the end. */
async function titlesFrom(currentSite: SiteId, finds: Finds, language?: SiteLanguage): Promise<ReadonlyArray<string>> {
  const answers = await answersFrom(currentSite, finds, { language });

  return answers.at(-1)?.titles ?? [];
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("prepareSearch", () => {
  it("loads this site's own indexes, whether they answer or not, and connects to the other sites", () => {
    const open = vi.fn((_address: IndexAddress) => Promise.reject<SiteIndex>(new Error("offline")));

    prepareSearch("di", "vi", { open });

    expect(open.mock.calls).toEqual([
      [{ currentSite: "di", language: "vi", site: "di" }],
      [{ currentSite: "di", language: "en", site: "di" }],
    ]);

    const links = [...document.head.querySelectorAll<HTMLLinkElement>("link[rel=preconnect][crossorigin]")];
    const origins = links.map((link) => new URL(link.href).origin);

    expect(origins).toContain("https://ui.codefastlabs.com");
    expect(origins).not.toContain("https://di.codefastlabs.com");
  });

  it("loads the English index alone where the site has no other", () => {
    const open = vi.fn((_address: IndexAddress) => new Promise<SiteIndex>(() => undefined));

    prepareSearch("ui", "vi", { open });

    expect(open.mock.calls).toEqual([[{ currentSite: "ui", language: "en", site: "ui" }]]);
  });
});

describe("the answers of searchSites", () => {
  it("begin with this site's pages once the typing rests, and add those of the others to their end", async () => {
    const finds = { en: { di: pages("Container"), ui: { ...pages("Table"), after: 200 } } };

    expect(await answersFrom("di", finds)).toEqual([
      { at: 300, status: "loading", titles: ["Container"] },
      { at: 500, status: "done", titles: ["Container", "Table"] },
    ]);
  });

  it("tell nothing before a site has answered, not even that nothing was found", async () => {
    expect(await answersFrom("di", { en: { di: { found: [], after: 900 } } })).toEqual([
      { at: 900, status: "loading", titles: [] },
      { at: 900, status: "done", titles: [] },
    ]);
  });

  it("leave out what a slow site finds until it answers, and move no page for it", async () => {
    const tracking = { found: [{ score: 9, title: "Consent" }], after: 5000 };
    const answers = await answersFrom("di", { en: { di: pages("Container"), tracking, ui: pages("Table", "Chart") } });

    expect(answers.map(({ titles }) => titles)).toEqual([
      ["Container"],
      ["Container", "Table", "Chart"],
      ["Container", "Table", "Chart", "Consent"],
    ]);
    expect(answers.map(({ status }) => status)).toEqual(["loading", "loading", "done"]);
    expect(answers[1]?.at).toBe(600);
  });

  it("go on without a site that never answers", async () => {
    const finds: Finds = { en: { di: pages("Container"), tracking: { found: [], after: "never" } } };

    expect((await answersFrom("di", finds)).at(-1)).toEqual({
      at: 10_300,
      status: "done",
      titles: ["Container"],
    });
  });

  it("list what the others find where this site is slow, once it had time to lead", async () => {
    const finds = { en: { di: { ...pages("Container"), after: 6000 }, ui: pages("Table") } };

    expect(await answersFrom("di", finds)).toEqual([
      { at: 3300, status: "loading", titles: [] },
      { at: 3300, status: "loading", titles: ["Table"] },
      { at: 6000, status: "done", titles: ["Table", "Container"] },
    ]);
  });

  it("say that a search failed where this site's own index does, and still list the others", async () => {
    const finds: Finds = { en: { di: { found: [], after: "fails" }, ui: pages("Table") } };

    expect((await answersFrom("di", finds)).at(-1)).toMatchObject({ status: "failed", titles: ["Table"] });
  });

  it("say nothing of another site that fails, except on the hub, whose readers search them all", async () => {
    const finds: Finds = { en: { di: pages("Container"), ui: { found: [], after: "fails" } } };

    expect((await answersFrom("di", finds)).at(-1)).toMatchObject({ status: "done", titles: ["Container"] });
    expect((await answersFrom("hub", finds)).at(-1)).toMatchObject({ status: "failed", titles: ["Container"] });
  });

  it("wait a moment on the hub for the sites that answer at about the same time, and rank them together", async () => {
    const di = { found: [{ score: 2, title: "Container" }], after: 400 };

    expect(await answersFrom("hub", { en: { di, tracking: { found: [], after: 2000 }, ui: pages("Table") } })).toEqual([
      { at: 600, status: "loading", titles: ["Container", "Table"] },
      { at: 2000, status: "done", titles: ["Container", "Table"] },
    ]);
  });

  it("list the pages in the reader's language before the English ones, and ask each index for its own words", async () => {
    const finds = { en: { di: pages(...numbered("en", 20)) }, vi: { di: pages("một", "hai") } };

    expect(await titlesFrom("di", finds, "vi")).toEqual(["một", "hai", ...numbered("en", 12)]);

    // The English index is not asked for a word with marks.
    const marked = { language: "vi", query: "vòng" } as const;
    const found = { en: { di: pages("en") }, vi: { di: { found: [{ matched: "vòng", title: "một" }] } } };

    expect((await answersFrom("di", found, marked)).at(-1)?.titles).toEqual(["một"]);
  });
});

describe("the order of the pages of several sites", () => {
  /** A site where some pages hold "container": the best of them with their scores, then the rest, which score little. */
  function site(of: number, holding: number, best: Readonly<Record<string, number>>, rest: string): SiteFinds {
    const titles = Object.entries(best);
    const found = [
      ...titles.map(([title, score]) => ({ score, title })),
      ...numbered(rest, holding - titles.length).map((title) => ({ score: 0.001, title })),
    ];

    return { found, of };
  }

  // As the indexes of the live sites answered: nearly every page of `di` has the word, so it weighs little there.
  const answers = {
    en: {
      di: site(53, 47, { "Your first container": 1.65, Container: 1.62 }, "di"),
      hub: site(3, 1, { Home: 0.4 }, "hub"),
      tracking: site(29, 1, { "Consent banner": 6.25 }, "tracking"),
      ui: site(158, 17, { Table: 6.93, Chart: 6.56 }, "ui"),
    },
  };

  it("starts with the best pages of the site itself, whatever those of the others score", async () => {
    const titles = await titlesFrom("di", answers);

    expect(titles.slice(0, 12)).toEqual(["Your first container", "Container", ...numbered("di", 10)]);
    expect(titles.slice(12)).toEqual(["Table", "Chart", "Consent banner", "Home", ...numbered("ui", 2)]);
  });

  it("puts the site that is about a word before those that only use it", async () => {
    const titles = await titlesFrom("ui", answers);

    expect(titles.slice(12)).toEqual([
      "Your first container",
      "Container",
      "Consent banner",
      "Home",
      ...numbered("di", 2),
    ]);
  });

  it("ranks the hub's few pages among those of every site", async () => {
    const titles = await titlesFrom("hub", answers);

    expect(titles).toHaveLength(12);
    expect(titles.slice(0, 6)).toEqual([
      "Your first container",
      "Container",
      "Table",
      "Chart",
      "Consent banner",
      "Home",
    ]);
  });

  it("keeps a translated site's own pages together, before every other site", async () => {
    const vi = { di: site(4, 2, { "Container đầu tiên": 3 }, "vi"), hub: site(2, 1, { "Trang chủ": 1 }, "vi-hub") };
    const titles = await titlesFrom("di", { ...answers, vi }, "vi");

    expect(titles.slice(0, 4)).toEqual(["Container đầu tiên", "vi-0", "Your first container", "Container"]);
    expect(titles.slice(14, 17)).toEqual(["Trang chủ", "Table", "Chart"]);
  });

  it("takes a few pages of each other site", async () => {
    const { ui } = answers.en;

    expect(await titlesFrom("tv", { en: { ui } })).toEqual(["Table", "Chart", ...numbered("ui", 3)]);
  });

  it("lists nothing of a site that has only the first letters of the word", async () => {
    const found = numbered("di", 53).map((title) => ({ matched: "c", score: 9, title }));
    const finds = { en: { di: { found, of: 53 }, ui: pages("Table") } };

    expect(await titlesFrom("hub", finds)).toEqual(["Table"]);
    expect(await titlesFrom("di", finds)).toEqual(["Table"]);
  });
});
