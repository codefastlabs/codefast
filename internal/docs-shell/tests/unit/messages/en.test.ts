import { en } from "#messages/en";

describe("the English words", () => {
  it("write a day in British order, long or short, whatever the time zone", () => {
    expect(en.day("2026-12-06")).toBe("6 December 2026");
    expect(en.day("2026-12-06", true)).toBe("6 Dec 2026");
  });

  it("count one thing in the singular", () => {
    expect(en.search.results(1)).toBe("1 result");
    expect(en.search.results(3)).toBe("3 results");
    expect(en.component.parts(1)).toBe("1 part");
  });

  it("name one page of a section by the singular of its title", () => {
    expect(en.filter.noun("Examples")).toEqual(["example", "examples"]);
    expect(en.filter.label("Examples")).toBe("Filter examples");
  });
});
