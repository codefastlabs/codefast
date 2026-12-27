import type { SiteLanguage } from "#messages/languages";
import type { LanguageIndex, MergeableIndex, PagefindResultData } from "#search/search";
import { mergeLiveIndexes, pagePath, searchSites, toSearchHits } from "#search/search";
import type { SiteId } from "#site/site-origin";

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

/** What the index of a site holds of a page, for the tests that never look at its words. */
function indexed(meta: PagefindResultData["meta"], url: string): PagefindResultData {
  return { content: "", locations: [], meta, url };
}

describe("toSearchHits", () => {
  it("lists a page once whatever its trailing slash, labelled with its site's short name", () => {
    const hits = toSearchHits(
      [
        indexed({ site: "ui", title: "First" }, "/guides/first/"),
        indexed({ site: "ui", title: "First" }, "/guides/first"),
        indexed({ site: "hub", title: "Privacy" }, "https://codefastlabs.com/privacy/"),
        indexed({}, "/untitled/"),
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
    const translated = indexed({ site: "di", title: "Container đầu tiên" }, "/vi/guides/first/");
    const english = indexed({ site: "di", title: "First container", title_vi: "Container đầu tiên" }, "/guides/first/");
    const hit = { path: "/guides/first", site: "di", title: "Container đầu tiên", url: "/guides/first" };

    expect(toSearchHits([translated, english], "di", "vi")).toEqual([hit]);
    expect(toSearchHits([english], "di", "vi")).toEqual([hit]);
  });

  it("marks the title of a page that is still in English", () => {
    expect(toSearchHits([indexed({ site: "di", title: "Scopes" }, "/guides/scopes/")], "di", "vi")).toEqual([
      { path: "/guides/scopes", site: "di", title: "Scopes", titleLang: "en", url: "/guides/scopes" },
    ]);
  });

  it("opens a page of another site in the reader's language where that site ships it", () => {
    const urls = toSearchHits(
      [
        indexed({ site: "di", title: "Scopes" }, "https://di.codefastlabs.com/guides/scopes/"),
        indexed({ site: "hub", title: "Quyền riêng tư" }, "https://codefastlabs.com/vi/privacy/"),
        indexed({ site: "hub", title: "Codefast" }, "https://codefastlabs.com/"),
        indexed({ site: "ui", title: "Select" }, "https://ui.codefastlabs.com/api/select/"),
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

/** An index that keeps what is merged into it. */
function recorder(): {
  readonly calls: Array<[url: string, baseUrl: string, site: SiteId]>;
  readonly index: MergeableIndex;
} {
  const calls: Array<[url: string, baseUrl: string, site: SiteId]> = [];

  return {
    calls,
    index: {
      mergeIndex: async (url, { baseUrl, mergeFilter }) => {
        calls.push([url, baseUrl, mergeFilter.site]);
      },
    },
  };
}

describe("mergeLiveIndexes", () => {
  it("merges every other live site that answers, and skips one that does not", async () => {
    const { calls, index } = recorder();
    const probed: Array<string> = [];

    const sites = await mergeLiveIndexes(index, "hub", "en", async (url) => {
      probed.push(url);

      return url !== "https://ui.codefastlabs.com/pagefind/";
    });

    expect(probed).toEqual([
      "https://ui.codefastlabs.com/pagefind/",
      "https://tv.codefastlabs.com/pagefind/",
      "https://theme.codefastlabs.com/pagefind/",
      "https://di.codefastlabs.com/pagefind/",
      "https://di-testing.codefastlabs.com/pagefind/",
      "https://tracking.codefastlabs.com/pagefind/",
      "https://cli.codefastlabs.com/pagefind/",
      "https://typescript-config.codefastlabs.com/pagefind/",
    ]);
    expect(sites).toEqual(["tv", "theme", "di", "di-testing", "tracking", "cli", "typescript-config"]);
    expect(calls.map(([url]) => url)).toEqual(probed.slice(1));
  });

  it("merges a reachable site's bundle with its own origin as the base URL, marked as that site's", async () => {
    const { calls, index } = recorder();

    await mergeLiveIndexes(index, "hub", "en", async () => true);

    expect(calls.slice(0, 2)).toEqual([
      ["https://ui.codefastlabs.com/pagefind/", "https://ui.codefastlabs.com/", "ui"],
      ["https://tv.codefastlabs.com/pagefind/", "https://tv.codefastlabs.com/", "tv"],
    ]);
  });

  it("never merges the site's own index", async () => {
    expect(await mergeLiveIndexes(recorder().index, "ui", "en", async () => true)).toEqual([
      "hub",
      "tv",
      "theme",
      "di",
      "di-testing",
      "tracking",
      "cli",
      "typescript-config",
    ]);
  });

  it("asks only the sites that ship a language for their index in it", async () => {
    const { calls, index } = recorder();
    const probe = vi.fn(async () => true);

    expect(await mergeLiveIndexes(index, "hub", "vi", probe)).toEqual(["di"]);
    expect(probe.mock.calls).toEqual([["https://di.codefastlabs.com/pagefind/vi/"]]);
    expect(calls).toEqual([["https://di.codefastlabs.com/pagefind/vi/", "https://di.codefastlabs.com/", "di"]]);
  });
});

/** One page as an index answers with it: its title, and the words the query matched among those of the page. */
interface FoundPage {
  readonly matched: ReadonlyArray<string>;
  readonly score?: number;
  readonly title: string;
}

/** What the index of a site finds, and how many pages the site has. */
interface SiteAnswer {
  readonly found: ReadonlyArray<FoundPage>;
  readonly of: number;
}

type SiteAnswers = Partial<Record<SiteId, SiteAnswer>>;

/** Pages that hold the word every test asks for unless it says otherwise. */
function withScope(...titles: ReadonlyArray<string>): ReadonlyArray<FoundPage> {
  return titles.map((title) => ({ matched: ["scope"], title }));
}

/** Titles of pages, numbered from the best down. */
function numbered(name: string, count: number): ReadonlyArray<string> {
  return Array.from({ length: count }, (_, position) => `${name}-${String(position)}`);
}

/** The indexes of a language that answer any query alike, or with nothing, as they do for a superseded one. */
function answering(answers: SiteAnswers | undefined, onQuery: (query: string) => void): LanguageIndex {
  return {
    index: {
      debouncedSearch: async (query) => {
        onQuery(query);

        return answers === undefined ? null : {};
      },
      search: async (_query, { filters: { site } }) => ({
        results: (answers?.[site]?.found ?? []).map(({ matched, score = 1, title }) => ({
          data: async (): Promise<PagefindResultData> => ({
            content: `Every page ${matched.join(" ")}`,
            locations: matched.map((_, position) => position + 2),
            meta: { site, title },
            url: `/${title}/`,
          }),
          score,
        })),
      }),
    },
    pages: Object.fromEntries(Object.entries(answers ?? {}).map(([site, answer]) => [site, answer.of])),
  };
}

async function searchFrom(
  site: SiteId,
  language: SiteLanguage,
  query: string,
  answers: Partial<Record<SiteLanguage, SiteAnswers>>,
): Promise<{ readonly asked: Partial<Record<SiteLanguage, string>>; readonly titles: Array<string> | undefined }> {
  const asked: Partial<Record<SiteLanguage, string>> = {};
  const hits = await searchSites(site, language, query, async (_site, searched) =>
    answering(answers[searched], (typed) => {
      asked[searched] = typed;
    }),
  );

  return { asked, titles: hits?.map((hit) => hit.title) };
}

/** Searches `di`, whose pages alone answer. */
function searchDi(
  language: SiteLanguage,
  query: string,
  found: Partial<Record<SiteLanguage, ReadonlyArray<FoundPage>>>,
): ReturnType<typeof searchFrom> {
  const answers = Object.fromEntries(
    Object.entries(found).map(([searched, pages]) => [searched, { di: { found: pages, of: 100 } }]),
  );

  return searchFrom("di", language, query, answers);
}

describe("searchSites", () => {
  it("asks the English index alone on an English page", async () => {
    expect(await searchDi("en", "scope", { en: withScope("one", "two") })).toEqual({
      asked: { en: "scope" },
      titles: ["one", "two"],
    });
  });

  it("puts what the reader's language finds before the English pages, the best of each", async () => {
    const many = numbered("en", 20);
    const { asked, titles } = await searchDi("vi", "scope", { en: withScope(...many), vi: withScope("một", "hai") });

    expect(asked).toEqual({ en: "scope", vi: "scope" });
    expect(titles).toEqual(["một", "hai", ...many.slice(0, 12)]);
  });

  it("answers nothing once a newer query superseded this one in either index", async () => {
    expect(await searchDi("vi", "scope", { en: withScope("one") })).toMatchObject({ titles: undefined });
    expect(await searchDi("vi", "scope", { vi: withScope("một") })).toMatchObject({ titles: undefined });
  });

  describe("asks the English index", () => {
    /** The words of a query the English index is asked for, or nothing where it is not asked at all. */
    async function askedInEnglish(query: string, language: SiteLanguage = "vi"): Promise<string | undefined> {
      return (await searchDi(language, query, { en: withScope("one"), vi: withScope("một") })).asked.en;
    }

    it("only for the words typed without marks", async () => {
      expect(await askedInEnglish("Vòng đời scope")).toBe("scope");
      expect(await askedInEnglish("vòng đời")).toBeUndefined();
    });

    it("for no word that Vietnamese writes without marks, beside one that has them", async () => {
      for (const query of ["phạm vi", "so sánh", "an toàn", "cho phép", "Theo dõi", "in kết quả", "trang chủ"]) {
        expect(await askedInEnglish(query)).toBeUndefined();
        expect(await askedInEnglish(query, "en")).toBeUndefined();
      }

      expect(await askedInEnglish("cho mỗi request")).toBe("request");
    });

    it("for an English word that no Vietnamese one looks like, however short", async () => {
      expect(await askedInEnglish("hàm get")).toBe("get");
      expect(await askedInEnglish("hàm main là gì")).toBe("main");
      expect(await askedInEnglish("gói tv")).toBe("tv");
    });

    it("for no sign that stands alone, and neither is the reader's own", async () => {
      expect(await askedInEnglish("bật / tắt")).toBeUndefined();
      expect(await askedInEnglish("scope - @codefast/di")).toBe("scope @codefast/di");
      expect((await searchDi("vi", "bật / tắt", { vi: withScope("một") })).asked).toEqual({ vi: "bật tắt" });
    });

    it("for every word of a query without marks", async () => {
      expect(await askedInEnglish("run in a scope")).toBe("run in a scope");
      expect(await askedInEnglish("pham vi")).toBe("pham vi");
    });
  });
});

describe("the order of the pages of several sites", () => {
  /** A site where some pages hold "container": the best of them with their scores, then the rest, which score little. */
  function site(of: number, holding: number, best: Readonly<Record<string, number>>, rest: string): SiteAnswer {
    const titles = Object.entries(best);
    const found = [
      ...titles.map(([title, score]) => ({ score, title })),
      ...numbered(rest, holding - titles.length).map((title) => ({ score: 0.001, title })),
    ];

    return { found: found.map((page) => ({ ...page, matched: ["container"] })), of };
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
    const { titles } = await searchFrom("di", "en", "container", answers);

    expect(titles?.slice(0, 12)).toEqual(["Your first container", "Container", ...numbered("di", 10)]);
    expect(titles?.slice(12)).toEqual(["Table", "Chart", "Consent banner", "Home", ...numbered("ui", 2)]);
  });

  it("puts the site that is about a word before those that only use it", async () => {
    const { titles } = await searchFrom("ui", "en", "container", answers);

    expect(titles?.slice(12)).toEqual([
      "Your first container",
      "Container",
      "Consent banner",
      "Home",
      ...numbered("di", 2),
    ]);
  });

  it("ranks the hub's few pages among those of every site", async () => {
    const { titles } = await searchFrom("hub", "en", "container", answers);

    expect(titles).toHaveLength(12);
    expect(titles?.slice(0, 6)).toEqual([
      "Your first container",
      "Container",
      "Table",
      "Chart",
      "Consent banner",
      "Home",
    ]);
  });

  it("keeps a translated site's own pages together, before every other site", async () => {
    const { titles } = await searchFrom("di", "vi", "container", {
      ...answers,
      vi: { di: site(4, 2, { "Container đầu tiên": 3 }, "vi"), hub: site(2, 1, { "Trang chủ": 1 }, "vi-hub") },
    });

    expect(titles?.slice(0, 4)).toEqual(["Container đầu tiên", "vi-0", "Your first container", "Container"]);
    expect(titles?.slice(14, 17)).toEqual(["Trang chủ", "Table", "Chart"]);
  });

  it("takes a few pages of each other site", async () => {
    const { ui } = answers.en;
    const empty = { found: [], of: 16 };

    expect((await searchFrom("tv", "en", "container", { en: { tv: empty, ui } })).titles).toEqual([
      "Table",
      "Chart",
      ...numbered("ui", 3),
    ]);
  });

  it("lists nothing of a site that has only the first letters of the word", async () => {
    const letters = numbered("di", 53).map((title) => ({ matched: ["a"], score: 0.02, title }));
    const pages = [{ matched: ["aria-label"], score: 1.2, title: "Button" }];
    const found = { en: { di: { found: letters, of: 53 }, hub: { found: [], of: 3 }, ui: { found: pages, of: 158 } } };

    expect((await searchFrom("hub", "en", "aria", found)).titles).toEqual(["Button"]);
    expect((await searchFrom("di", "en", "aria", found)).titles).toEqual(["Button"]);
  });
});

describe("the pages a search keeps", () => {
  /** Whether a page whose words the query matched is listed, from the English index or the Vietnamese one. */
  async function kept(query: string, ...matched: ReadonlyArray<string>): Promise<boolean> {
    return ((await searchDi("en", query, { en: [{ matched, title: "page" }] })).titles ?? []).length > 0;
  }

  /** Whether a reader of Vietnamese is shown an English page whose words the query matched. */
  async function keptForVietnamese(query: string, ...matched: ReadonlyArray<string>): Promise<boolean> {
    const answers = { en: [{ matched, title: "page" }], vi: [] };

    return ((await searchDi("vi", query, answers)).titles ?? []).length > 0;
  }

  async function keptInVietnamese(query: string, ...matched: ReadonlyArray<string>): Promise<boolean> {
    const answers = { en: [], vi: [{ matched, title: "page" }] };

    return ((await searchDi("vi", query, answers)).titles ?? []).length > 0;
  }

  it("leaves out a page that shares no more than the first letters of a word", async () => {
    expect(await kept("banana", "be", "b")).toBe(false);
    expect(await kept("solitary", "so")).toBe(false);
    expect(await kept("openAccount", "open")).toBe(false);
  });

  it("asks a page for every word", async () => {
    expect(await kept("test bed", "test")).toBe(false);
    expect(await kept("test bed", "tests", "bed")).toBe(true);
  });

  it("finds a word that ends another way, inside a longer one or between signs", async () => {
    expect(await kept("disposing", "disposed.")).toBe(true);
    expect(await kept("named", "container.whenNamed(")).toBe(true);
    expect(await kept("@codefast/di", '"@codefast/di";')).toBe(true);
    expect(await kept("per-request", "perRequest")).toBe(true);
    expect(await kept("scope +", "scope")).toBe(true);
  });

  it("finds a short word whole", async () => {
    expect(await kept("di", "di")).toBe(true);
    expect(await kept("di", "d")).toBe(false);
  });

  it("finds a Vietnamese word typed with its marks, without them, or in part", async () => {
    for (const query of ["đường dẫn", "duong dan", "Đường D", "đườ"]) {
      expect(await keptInVietnamese(query, "đường", "dẫn,")).toBe(true);
    }
  });

  it("asks an English page for the whole of a word that may be Vietnamese without its marks", async () => {
    expect(await keptForVietnamese("pham vi", "phase", "via")).toBe(false);
    expect(await keptForVietnamese("in ra", "in", "trace")).toBe(false);
    expect(await keptForVietnamese("lop", "developer")).toBe(false);
    expect(await keptForVietnamese("run", "running")).toBe(false);
    expect(await kept("run", "running")).toBe(true);
  });

  it("finds that whole word between signs and inside a line of code", async () => {
    expect(await keptForVietnamese("run", "`run()`,")).toBe(true);
    expect(await keptForVietnamese("get", "container.get(Token)")).toBe(true);
  });

  it("finds any other English word for a reader of Vietnamese as on an English page", async () => {
    expect(await keptForVietnamese("contai", "container")).toBe(true);
    expect(await keptForVietnamese("disposing", "disposed.")).toBe(true);
    expect(await keptForVietnamese("test", "tests")).toBe(true);
  });

  it("asks a Vietnamese page for the whole of a word, which never changes its ending", async () => {
    expect(await keptInVietnamese("thuộc", "thử")).toBe(false);
    expect(await keptInVietnamese("banana", "bạn")).toBe(false);
  });
});
