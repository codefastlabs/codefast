import { countWord } from "#count-word";

describe("countWord", () => {
  it("writes counts up to ten in words and larger ones in digits", () => {
    expect([0, 4, 10, 11, 68].map((count) => countWord(count))).toEqual(["zero", "four", "ten", "11", "68"]);
  });
});
