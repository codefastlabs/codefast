import { pagePlace } from "#language";
import { ENGLISH, VIETNAMESE } from "#tests/support/words";

const PLACES = {
  docsDir: "/repo/docs",
  languages: {
    en: { facts: { count: "two" }, words: ENGLISH },
    vi: { facts: { count: "hai" }, words: VIETNAMESE },
  },
};

describe("pagePlace", () => {
  it("takes a page for English unless it is in the folder of a language the site ships", () => {
    const english = { facts: { count: "two" }, language: "en", root: "/repo/docs", words: ENGLISH };

    expect(pagePlace("/repo/docs/index.mdx", PLACES)).toEqual(english);
    expect(pagePlace("/repo/docs/guides/first.mdx", PLACES)).toEqual(english);
    expect(pagePlace("/repo/docs/fr/guides/first.mdx", PLACES)).toEqual(english);
  });

  it("gives a translated page its language's folder, facts and words, and the English page at the same path", () => {
    expect(pagePlace("/repo/docs/vi/guides/first.mdx", PLACES)).toEqual({
      facts: { count: "hai" },
      language: "vi",
      root: "/repo/docs/vi",
      source: "/repo/docs/guides/first.mdx",
      words: VIETNAMESE,
    });
  });
});
