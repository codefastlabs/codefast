import { describe, expect, it } from "vitest";

import type { AbInvocation, BenchInvocation } from "#flags";
import {
  AB_ROUNDS,
  asksForHelp,
  COMMANDS,
  DEFAULT_ROUNDS,
  parseFlags,
  QUICK_ROUNDS,
  resolveRounds,
  USAGE,
} from "#flags";

const seed = (): number => 42;

function bench(argv: ReadonlyArray<string>): BenchInvocation {
  const invocation = parseFlags(argv, seed);
  if (invocation.command !== "bench") {
    throw new Error(`expected bench, got ${invocation.command}`);
  }
  return invocation;
}

function ab(argv: ReadonlyArray<string>): AbInvocation {
  const invocation = parseFlags(["ab", ...argv], seed);
  if (invocation.command !== "ab") {
    throw new Error(`expected ab, got ${invocation.command}`);
  }
  return invocation;
}

describe("parseFlags", () => {
  it("defaults to a whole-suite bench", () => {
    expect(parseFlags([], seed)).toEqual({
      command: "bench",
      only: null,
      libraries: null,
      rounds: null,
      quick: false,
      seed: 42,
      json: false,
    });
  });

  it("reads lists, rounds, the seed and --json", () => {
    expect(bench(["--only", "a, b", "--library", "x", "--rounds", "3", "--seed", "9", "--json"])).toMatchObject({
      only: ["a", "b"],
      libraries: ["x"],
      rounds: 3,
      seed: 9,
      json: true,
    });
  });

  it("resolves default rounds per command and library count", () => {
    expect(resolveRounds(bench([]), 3)).toBe(6);
    expect(resolveRounds(bench([]), 7)).toBe(7);
    expect(resolveRounds(bench([]), 1)).toBe(DEFAULT_ROUNDS);
    expect(resolveRounds(bench(["--quick"]), 3)).toBe(QUICK_ROUNDS);
    expect(resolveRounds(bench(["--rounds", "4"]), 3)).toBe(4);
  });

  it("takes ab's scenario ids as its argument, and every row without one", () => {
    expect(ab(["a,b", "--base", "main"])).toMatchObject({ only: ["a", "b"], base: "main" });
    expect(ab([])).toMatchObject({ only: null, base: "HEAD" });
  });

  it("keeps ab's default rounds when quick, so its sides alternate", () => {
    expect(resolveRounds(ab(["a", "--quick"]), 1)).toBe(AB_ROUNDS);
  });

  it("ignores the `--` pnpm forwards", () => {
    expect(parseFlags(["--", "check", "--only", "a"], seed)).toMatchObject({ command: "check", only: ["a"] });
    expect(parseFlags(["check", "--", "--only", "a"], seed)).toMatchObject({ command: "check", only: ["a"] });
    expect(ab(["a", "--", "--base", "main"])).toMatchObject({ base: "main" });
  });

  it("parses check, diff, list and profile", () => {
    expect(parseFlags(["check", "--show"], seed)).toMatchObject({ command: "check", show: true });
    expect(parseFlags(["diff"], seed)).toEqual({ command: "diff", before: null, after: null, json: false });
    expect(parseFlags(["diff", "a.json", "b.json", "--json"], seed)).toEqual({
      command: "diff",
      before: "a.json",
      after: "b.json",
      json: true,
    });
    expect(parseFlags(["list"], seed)).toEqual({ command: "list", json: false });
    expect(parseFlags(["profile", "a"], seed)).toEqual({
      command: "profile",
      id: "a",
      library: null,
      vs: null,
      seed: 42,
      json: false,
    });
    expect(parseFlags(["profile", "a", "--library", "x"], seed)).toMatchObject({ library: "x" });
    expect(parseFlags(["profile", "a", "--library", "x", "--vs", "y"], seed)).toMatchObject({ library: "x", vs: "y" });
  });

  it.each([
    [["--nope"], "Unknown option"],
    [["--rounds", "0"], "positive integer"],
    [["--rounds", "2x"], "positive integer"],
    [["--only", ","], "comma-separated list"],
    [["ab", "a", "b"], 'Unexpected argument "b"'],
    [["ab", "a", "--only", "b"], "--only does not apply to ab"],
    [["ab", "a", "--library", "x"], "--library does not apply to ab"],
    [["--save"], "Unknown option '--save'"],
    [["diff", "a", "b", "c"], 'Unexpected argument "c"'],
    [["--base", "main"], "--base does not apply to bench"],
    [["--show"], "--show does not apply to bench"],
    [["list", "--only", "a"], "--only does not apply to list"],
    [["profile"], "profile takes <id>"],
    [["profile", "a", "--library", "x,y"], "profile takes one library"],
    [["profile", "a", "--vs", "x,y"], "--vs takes one library"],
    [["--vs", "x"], "--vs does not apply to bench"],
    [["stray"], 'Unexpected argument "stray"'],
  ])("rejects %j", (argv, message) => {
    expect(() => parseFlags(argv, seed)).toThrow(message);
  });
});

describe("asksForHelp", () => {
  it("finds --help, -h or help before any --", () => {
    expect(asksForHelp(["--help"])).toBe(true);
    expect(asksForHelp(["ab", "-h"])).toBe(true);
    expect(asksForHelp(["help"])).toBe(true);
    expect(asksForHelp(["--only", "a"])).toBe(false);
    expect(asksForHelp(["--", "--help"])).toBe(false);
  });
});

describe("USAGE", () => {
  it("lists every command with its arguments", () => {
    for (const command of Object.keys(COMMANDS)) {
      expect(USAGE).toContain(command === "bench" ? "  bench [--only <ids>]" : `  bench ${command}`);
    }
    expect(USAGE).toContain("bench ab [<id>[,<id>…]]");
    expect(USAGE).toContain("bench profile <id>");
  });
});
