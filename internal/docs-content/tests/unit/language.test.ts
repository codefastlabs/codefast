import { pagePlace } from "#language";

const PLACES = { docsDir: "/repo/docs", facts: { count: "two" }, languages: { vi: { facts: { count: "hai" } } } };

describe("pagePlace", () => {
  it("takes a page for English unless it is in the folder of a language the site ships", () => {
    const english = { facts: { count: "two" }, language: "en", root: "/repo/docs" };

    expect(pagePlace("/repo/docs/index.mdx", PLACES)).toEqual(english);
    expect(pagePlace("/repo/docs/guides/first.mdx", PLACES)).toEqual(english);
    expect(pagePlace("/repo/docs/fr/guides/first.mdx", PLACES)).toEqual(english);
  });

  it("gives a translated page its language's folder and facts, and the English page at the same path", () => {
    expect(pagePlace("/repo/docs/vi/guides/first.mdx", PLACES)).toEqual({
      facts: { count: "hai" },
      language: "vi",
      root: "/repo/docs/vi",
      source: "/repo/docs/guides/first.mdx",
    });
  });
});
