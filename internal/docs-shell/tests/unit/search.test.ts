import type { MergeableIndex } from "#search";
import { mergeLiveIndexes, normalizePageUrl, toSearchHits } from "#search";

describe("normalizePageUrl", () => {
  it("writes Pagefind's directory URLs the way the manifest does", () => {
    expect(normalizePageUrl("/")).toBe("/");
    expect(normalizePageUrl("/index.html")).toBe("/");
    expect(normalizePageUrl("/guides/how-to/first/")).toBe("/guides/how-to/first");
    expect(normalizePageUrl("/guides/how-to/first/index.html")).toBe("/guides/how-to/first");
    expect(normalizePageUrl("/guides/how-to/first")).toBe("/guides/how-to/first");
    expect(normalizePageUrl("https://ui.codefastlabs.com/guides/")).toBe("https://ui.codefastlabs.com/guides");
  });
});

describe("toSearchHits", () => {
  it("lists a page once whatever its trailing slash, labelled with its site's short name and section", () => {
    const hits = toSearchHits(
      [
        { excerpt: "a", meta: { section: "Guides", site: "ui", title: "First" }, url: "/guides/first/" },
        { excerpt: "b", meta: { site: "ui", title: "First" }, url: "/guides/first" },
        { excerpt: "c", meta: { site: "hub", title: "Privacy" }, url: "https://codefastlabs.com/privacy/" },
        { excerpt: "d", meta: {}, url: "/untitled/" },
      ],
      "ui",
    );

    expect(hits).toEqual([
      { excerpt: "a", section: "Guides", site: "ui", title: "First", url: "/guides/first" },
      {
        excerpt: "c",
        section: "",
        site: "codefastlabs.com",
        title: "Privacy",
        url: "https://codefastlabs.com/privacy",
      },
      { excerpt: "d", section: "", site: "ui", title: "/untitled", url: "/untitled" },
    ]);
  });
});

describe("mergeLiveIndexes", () => {
  it("merges every other live site that answers, and skips one that does not", async () => {
    const merged: Array<string> = [];
    const index: MergeableIndex = {
      mergeIndex: async (url) => {
        merged.push(url);
      },
    };
    const probed: Array<string> = [];

    const sites = await mergeLiveIndexes(index, "hub", async (origin) => {
      probed.push(origin);

      return origin !== "https://ui.codefastlabs.com";
    });

    expect(probed).toEqual([
      "https://ui.codefastlabs.com",
      "https://tv.codefastlabs.com",
      "https://theme.codefastlabs.com",
      "https://di.codefastlabs.com",
      "https://di-testing.codefastlabs.com",
      "https://tracking.codefastlabs.com",
      "https://cli.codefastlabs.com",
      "https://typescript-config.codefastlabs.com",
    ]);
    expect(sites).toEqual(["tv", "theme", "di", "di-testing", "tracking", "cli", "typescript-config"]);
    expect(merged).toEqual([
      "https://tv.codefastlabs.com/pagefind/",
      "https://theme.codefastlabs.com/pagefind/",
      "https://di.codefastlabs.com/pagefind/",
      "https://di-testing.codefastlabs.com/pagefind/",
      "https://tracking.codefastlabs.com/pagefind/",
      "https://cli.codefastlabs.com/pagefind/",
      "https://typescript-config.codefastlabs.com/pagefind/",
    ]);
  });

  it("merges a reachable site's bundle with its own origin as the base URL", async () => {
    const calls: Array<[string, string | undefined]> = [];
    const index: MergeableIndex = {
      mergeIndex: async (url, options) => {
        calls.push([url, options?.baseUrl]);
      },
    };

    expect(await mergeLiveIndexes(index, "hub", async () => true)).toEqual([
      "ui",
      "tv",
      "theme",
      "di",
      "di-testing",
      "tracking",
      "cli",
      "typescript-config",
    ]);
    expect(calls).toEqual([
      ["https://ui.codefastlabs.com/pagefind/", "https://ui.codefastlabs.com/"],
      ["https://tv.codefastlabs.com/pagefind/", "https://tv.codefastlabs.com/"],
      ["https://theme.codefastlabs.com/pagefind/", "https://theme.codefastlabs.com/"],
      ["https://di.codefastlabs.com/pagefind/", "https://di.codefastlabs.com/"],
      ["https://di-testing.codefastlabs.com/pagefind/", "https://di-testing.codefastlabs.com/"],
      ["https://tracking.codefastlabs.com/pagefind/", "https://tracking.codefastlabs.com/"],
      ["https://cli.codefastlabs.com/pagefind/", "https://cli.codefastlabs.com/"],
      ["https://typescript-config.codefastlabs.com/pagefind/", "https://typescript-config.codefastlabs.com/"],
    ]);
  });

  it("never merges the site's own index", async () => {
    const index: MergeableIndex = { mergeIndex: vi.fn(async () => {}) };

    expect(await mergeLiveIndexes(index, "ui", async () => true)).toEqual([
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
});
