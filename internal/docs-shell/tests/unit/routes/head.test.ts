import { pageHead } from "#routes/head";

const PAGE = { description: "What it is.", path: "/guides/first", site: "di", title: "First" } as const;

/** Each link of the page's head as its `rel`, its language and the path of its address. */
function linksOf(options: Parameters<typeof pageHead>[0]): Array<[string, string | undefined, string]> {
  return pageHead(options).links.map(({ href, hrefLang, rel }) => [rel, hrefLang, new URL(href).pathname]);
}

describe("pageHead", () => {
  it("names the page's own address alone when the page is in English alone", () => {
    expect(linksOf(PAGE)).toEqual([["canonical", undefined, "/guides/first"]]);
  });

  it("links a translated page to itself in every language, and other readers to the English one", () => {
    const alternates = [
      ["alternate", "en", "/guides/first"],
      ["alternate", "vi", "/vi/guides/first"],
      ["alternate", "x-default", "/guides/first"],
    ];

    expect(linksOf({ ...PAGE, translations: ["vi"] })).toEqual([
      ["canonical", undefined, "/guides/first"],
      ...alternates,
    ]);
    expect(linksOf({ ...PAGE, language: "vi", translations: ["vi"] })).toEqual([
      ["canonical", undefined, "/vi/guides/first"],
      ...alternates,
    ]);
  });

  it("names the package in the title of every page, and first in that of the home", () => {
    const titlesOf = (options: Parameters<typeof pageHead>[0]) =>
      pageHead(options).meta.flatMap(
        ({ content, property, title }) => (property === "og:title" ? content : title) ?? [],
      );

    expect(titlesOf(PAGE)).toEqual(["First — @codefast/di", "First — @codefast/di"]);
    expect(titlesOf({ ...PAGE, path: "/" })).toEqual(["@codefast/di — First", "@codefast/di — First"]);
    expect(titlesOf({ ...PAGE, path: "/", site: "hub" })).toEqual(["Codefast — First", "Codefast — First"]);
  });

  it("writes the home's address with no slash at its end, in every language", () => {
    const home = pageHead({ ...PAGE, language: "vi", path: "/", translations: ["vi"] });
    const origin = new URL(home.links[0]?.href ?? "").origin;

    expect(home.links.map(({ href }) => href)).toEqual([`${origin}/vi`, origin, `${origin}/vi`, origin]);
    expect(home.meta).toContainEqual({ content: `${origin}/vi`, property: "og:url" });
  });

  it("shows the site's link preview, in the language of the page", () => {
    const picture = (language?: string) =>
      pageHead({ ...PAGE, language }).meta.find(({ property }) => property === "og:image")?.["content"];

    expect(picture()).toBe("https://di.codefastlabs.com/og.png");
    expect(picture("vi")).toBe("https://di.codefastlabs.com/vi/og.png");
  });
});
