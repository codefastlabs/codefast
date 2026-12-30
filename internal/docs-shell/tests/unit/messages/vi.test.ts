import { en } from "#messages/en";
import { BARE_WORDS } from "#messages/languages";
import { vi as vietnamese } from "#messages/vi";
import { fold } from "#search/search-index";

/** What a table says, by path, such as `search.close`. A sentence that takes a value is a function: it says its source. */
function wordsOf(value: unknown, path: ReadonlyArray<string> = []): Array<readonly [path: string, words: string]> {
  return typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, nested]) => wordsOf(nested, [...path, key]))
    : [[path.join("."), String(value)]];
}

describe("the Vietnamese words", () => {
  it("are Vietnamese, but for the ones a reader of code knows in English", () => {
    const english = new Map(wordsOf(en));
    const same = wordsOf(vietnamese).filter(([path, words]) => english.get(path) === words);

    expect(same.map(([path]) => path)).toEqual([
      "brand.token",
      "gallery.noun",
      "logo.menu",
      "menu.title",
      "props.prop",
      "storedItems.places.cookie",
      "storedItems.places.local",
      "storedItems.places.session",
      "tabs.api",
    ]);
  });

  it("are known by their form without their marks", () => {
    const written = wordsOf(vietnamese).flatMap(([, words]) => words.normalize("NFC").match(/[\p{L}]+/gu) ?? []);
    const marked = written.filter((word) => fold(word) !== word.toLowerCase());

    expect(marked.length).toBeGreaterThan(500);
    expect(marked.filter((word) => !BARE_WORDS.vi.stripped.test(fold(word)))).toEqual([]);
  });

  it("write a day as Vietnamese does, long or short", () => {
    expect(vietnamese.day("2026-12-06")).toBe("6 tháng 12 năm 2026");
    expect(vietnamese.day("2026-12-06", true)).toBe("6/12/2026");
  });

  it("name a file with the picture it saves", () => {
    expect(vietnamese.brand.download("SVG", "Biểu tượng trên nền sáng")).toBe("Tải về SVG: Biểu tượng trên nền sáng");
    expect(vietnamese.brand.smallest("16px", "14px")).toBe("biểu tượng 16px, tên 14px");
  });

  it("count without a plural, in Vietnamese numerals", () => {
    expect([0, 4, 10, 11].map((count) => vietnamese.countWord(count))).toEqual(["không", "bốn", "mười", "11"]);
    expect(vietnamese.search.results(1)).toBe("1 kết quả");
    expect(vietnamese.search.results(3)).toBe("3 kết quả");
    expect(vietnamese.filter.noun("Ví dụ")).toEqual(["ví dụ", "ví dụ"]);
    expect(vietnamese.specimen.shows(5, 64)).toBe("Năm trên 64");
  });
});
