import { countWord } from "#count-word";

describe("countWord", () => {
  it("writes counts up to ten in words and larger ones in digits", () => {
    expect([0, 4, 10, 11, 68].map((count) => countWord(count))).toEqual(["zero", "four", "ten", "11", "68"]);
  });

  it("writes them in the language of the prose, and in digits where it does not know the words", () => {
    expect([0, 4, 10, 11].map((count) => countWord(count, "vi"))).toEqual(["không", "bốn", "mười", "11"]);
    expect(countWord(4, "fr")).toBe("4");
  });
});
