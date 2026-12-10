import { describe, expect, it } from "vitest";

import { AB_ROUNDS, DEFAULT_ROUNDS, parseFlags, QUICK_ROUNDS, resolveRounds } from "#flags";

const seed = (): number => 42;

describe("parseFlags", () => {
  it("defaults to a whole-suite bench", () => {
    expect(parseFlags([], seed)).toEqual({
      command: "bench",
      only: null,
      libraries: null,
      rounds: null,
      quick: false,
      save: false,
      seed: 42,
      base: "HEAD",
    });
  });

  it("reads lists, rounds and the seed", () => {
    const flags = parseFlags(["--only", "a, b", "--library", "x", "--rounds", "3", "--seed", "9"], seed);
    expect(flags).toMatchObject({ only: ["a", "b"], libraries: ["x"], rounds: 3, seed: 9 });
  });

  it("resolves default rounds per command and library count", () => {
    expect(resolveRounds(parseFlags([], seed), 3)).toBe(6);
    expect(resolveRounds(parseFlags([], seed), 7)).toBe(7);
    expect(resolveRounds(parseFlags([], seed), 1)).toBe(DEFAULT_ROUNDS);
    expect(resolveRounds(parseFlags(["--quick"], seed), 3)).toBe(QUICK_ROUNDS);
    expect(resolveRounds(parseFlags(["--rounds", "4"], seed), 3)).toBe(4);
  });

  it("takes ab's scenario ids as its argument", () => {
    expect(parseFlags(["ab", "a,b", "--base", "main"], seed)).toMatchObject({
      command: "ab",
      only: ["a", "b"],
      base: "main",
    });
  });

  it("ignores the `--` pnpm forwards", () => {
    expect(parseFlags(["--", "check", "--only", "a"], seed)).toMatchObject({ command: "check", only: ["a"] });
    expect(parseFlags(["check", "--", "--only", "a"], seed)).toMatchObject({ command: "check", only: ["a"] });
    expect(parseFlags(["ab", "a", "--", "--base", "main"], seed)).toMatchObject({ command: "ab", base: "main" });
  });

  it("keeps ab's default rounds when quick, so its sides alternate", () => {
    expect(resolveRounds(parseFlags(["ab", "a", "--quick"], seed), 1)).toBe(AB_ROUNDS);
  });

  it("parses check", () => {
    expect(parseFlags(["check"], seed).command).toBe("check");
  });

  it.each([
    [["--nope"], "Unknown option"],
    [["--rounds", "0"], "positive integer"],
    [["--rounds", "2x"], "positive integer"],
    [["--only", ","], "comma-separated list"],
    [["ab"], "ab takes the scenario ids"],
    [["ab", "a", "--only", "b"], "ab takes the scenario ids"],
    [["check", "--save"], "--save only applies"],
    [["--base", "main"], "--base only applies"],
    [["stray"], "Unexpected argument"],
    [["ab", "a", "--library", "x"], "--library does not apply to ab"],
    [["--save", "--only", "a"], "--save needs a whole-suite run"],
    [["--save", "--library", "x"], "--save needs a whole-suite run"],
    [["--save", "--quick"], "--save needs a whole-suite run"],
  ])("rejects %j", (argv, message) => {
    expect(() => parseFlags(argv, seed)).toThrow(message);
  });
});
