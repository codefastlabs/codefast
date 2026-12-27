import type { SiteLanguage } from "#languages";
import type { MergeableIndex, PagefindResultData, SearchableIndex } from "#search";
import { mergeLiveIndexes, pagePath, searchSites, toSearchHits } from "#search";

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

/** An index that keeps what is merged into it. */
function recorder(): {
  readonly calls: Array<[url: string, baseUrl: string | undefined]>;
  readonly index: MergeableIndex;
} {
  const calls: Array<[url: string, baseUrl: string | undefined]> = [];

  return {
    calls,
    index: {
      mergeIndex: async (url, options) => {
        calls.push([url, options?.baseUrl]);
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

  it("merges a reachable site's bundle with its own origin as the base URL", async () => {
    const { calls, index } = recorder();

    await mergeLiveIndexes(index, "hub", "en", async () => true);

    expect(calls.slice(0, 2)).toEqual([
      ["https://ui.codefastlabs.com/pagefind/", "https://ui.codefastlabs.com/"],
      ["https://tv.codefastlabs.com/pagefind/", "https://tv.codefastlabs.com/"],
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
    expect(calls).toEqual([["https://di.codefastlabs.com/pagefind/vi/", "https://di.codefastlabs.com/"]]);
  });
});

describe("searchSites", () => {
  /** An index that answers any query with `titles`, or with nothing, as one does whose query was superseded. */
  function answering(titles: ReadonlyArray<string> | undefined): SearchableIndex {
    const results = titles?.map((title) => ({
      data: async (): Promise<PagefindResultData> => ({ meta: { site: "di", title }, url: `/${title}/` }),
    }));

    return { debouncedSearch: async () => (results === undefined ? null : { results }) };
  }

  async function titlesOf(language: SiteLanguage, answers: Partial<Record<SiteLanguage, ReadonlyArray<string>>>) {
    const asked: Array<string> = [];
    const hits = await searchSites("di", language, "scope", async (_site, searched) => {
      asked.push(searched);

      return answering(answers[searched]);
    });

    return { asked, titles: hits?.map((hit) => hit.title) };
  }

  it("asks the English index alone on an English page", async () => {
    expect(await titlesOf("en", { en: ["one", "two"] })).toEqual({ asked: ["en"], titles: ["one", "two"] });
  });

  it("puts what the reader's language finds before the English pages, the best of each", async () => {
    const many = Array.from({ length: 20 }, (_, position) => `en-${String(position)}`);
    const { asked, titles } = await titlesOf("vi", { en: many, vi: ["một", "hai"] });

    expect(asked).toEqual(["vi", "en"]);
    expect(titles).toEqual(["một", "hai", ...many.slice(0, 12)]);
  });

  it("answers nothing once a newer query superseded this one in either index", async () => {
    expect(await titlesOf("vi", { en: ["one"] })).toMatchObject({ titles: undefined });
    expect(await titlesOf("vi", { vi: ["một"] })).toMatchObject({ titles: undefined });
  });
});
