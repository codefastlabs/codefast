import { BARE_WORDS } from "#messages/languages";

describe("a Vietnamese word without marks", () => {
  const { plain, stripped } = BARE_WORDS.vi;

  it("is one syllable, from a single vowel to seven letters", () => {
    for (const word of ["y", "vi", "pham", "lop", "sach", "khuya", "quyen", "truyen", "nguoi", "nghieng"]) {
      expect(word).toMatch(stripped);
    }
  });

  it("is told by its form from most English words", () => {
    for (const word of ["scope", "class", "bind", "test", "hook", "token", "string", "tv", "3"]) {
      expect(word).not.toMatch(stripped);
    }
  });

  it("is written so only with the vowels and endings that take no mark", () => {
    for (const word of ["a", "vi", "so", "theo", "trang", "nhanh", "ngoai", "khuya", "quay"]) {
      expect(word).toMatch(plain);
    }

    for (const word of ["lop", "sach", "biet", "nguoi", "get", "main", "key", "tree", "queue"]) {
      expect(word).toMatch(stripped);
      expect(word).not.toMatch(plain);
    }
  });
});
