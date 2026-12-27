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
  it("gives a page the folder, the facts and the words of its language", () => {
    const english = { facts: { count: "two" }, language: "en", root: "/repo/docs/en", words: ENGLISH };

    expect(pagePlace("/repo/docs/en/index.mdx", PLACES)).toEqual(english);
    expect(pagePlace("/repo/docs/en/guides/first.mdx", PLACES)).toEqual(english);
  });

  it("gives a translated page the English page at the same path", () => {
    expect(pagePlace("/repo/docs/vi/guides/first.mdx", PLACES)).toEqual({
      facts: { count: "hai" },
      language: "vi",
      root: "/repo/docs/vi",
      source: "/repo/docs/en/guides/first.mdx",
      words: VIETNAMESE,
    });
  });

  it.each(["index.mdx", "guides/first.mdx", "fr/guides/first.mdx", "constructor/first.mdx"])(
    "refuses a page in the folder of no language: %s",
    (file) => {
      expect(() => pagePlace(`/repo/docs/${file}`, PLACES)).toThrow(
        `${file}: a page is in the folder of its language, one of en, vi`,
      );
    },
  );
});
