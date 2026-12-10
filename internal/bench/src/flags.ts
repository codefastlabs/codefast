/** The command line every suite's bench script accepts. */
import { parseArgs } from "node:util";

/** `bench` measures, `check` verifies without timing, `ab` compares two builds of the subject. */
export type Command = "bench" | "check" | "ab";

/** A parsed command line. */
export interface Flags {
  readonly command: Command;
  /** Scenario ids to run, or `null` for all; `ab` takes them as positionals. */
  readonly only: ReadonlyArray<string> | null;
  /** Library names to run, or `null` for all; the run refuses a list without the subject. */
  readonly libraries: ReadonlyArray<string> | null;
  /** `--rounds`, or `null` for the command's default; `resolveRounds` settles it. */
  readonly rounds: number | null;
  readonly quick: boolean;
  readonly save: boolean;
  readonly seed: number;
  /** The git ref `ab` builds as its base side. */
  readonly base: string;
}

/** The fewest rounds a run takes when `--rounds` is not given. */
export const DEFAULT_ROUNDS = 5;

/** Rounds `ab` takes when `--rounds` is not given: even, so each side goes first equally often. */
export const AB_ROUNDS = 6;

/** Rounds a quick bench takes when `--rounds` is not given. */
export const QUICK_ROUNDS = 1;

/** The usage line printed with a flag error. */
export const USAGE: string =
  "usage: bench [check | ab <id>[,<id>…]] [--only <ids>] [--library <names>] [--rounds <n>] [--quick] [--save] " +
  "[--seed <n>] [--base <ref>]";

function list(value: string | undefined): ReadonlyArray<string> | null {
  if (value === undefined) {
    return null;
  }
  const items = value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  if (items.length === 0) {
    throw new Error(`Expected a comma-separated list, got "${value}"`);
  }
  return items;
}

function positiveInteger(name: string, value: string | undefined, fallback: number): number {
  if (value === undefined) {
    return fallback;
  }
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error(`--${name} takes a positive integer, got "${value}"`);
  }
  return Number(value);
}

/**
 * Parses a suite's arguments.
 *
 * @throws Error on an unknown flag, a malformed value, or a flag the command does not take.
 */
export function parseFlags(argv: ReadonlyArray<string>, randomSeed: () => number = defaultSeed): Flags {
  const { values, positionals } = parseArgs({
    // pnpm forwards a `--` separator verbatim wherever it was typed; no flag or id is `--`, so it carries nothing.
    args: argv.filter((value) => value !== "--"),
    allowPositionals: true,
    strict: true,
    options: {
      only: { type: "string" },
      library: { type: "string" },
      rounds: { type: "string" },
      quick: { type: "boolean", default: false },
      save: { type: "boolean", default: false },
      seed: { type: "string" },
      base: { type: "string" },
    },
  });
  const [first, ...rest] = positionals;
  const command: Command = first === "check" || first === "ab" ? first : "bench";
  const extra = command === "bench" ? positionals : rest;
  let only = list(values.only);
  if (command === "ab") {
    if (extra.length !== 1 || only !== null) {
      throw new Error("ab takes the scenario ids as one argument: ab <id>[,<id>…]");
    }
    only = list(extra[0]);
  } else if (extra.length > 0) {
    throw new Error(`Unexpected argument "${String(extra[0])}"`);
  }
  if (values.save && command !== "bench") {
    throw new Error("--save only applies to a bench run");
  }
  if (values.base !== undefined && command !== "ab") {
    throw new Error("--base only applies to ab");
  }
  if (values.library !== undefined && command === "ab") {
    throw new Error("--library does not apply to ab, which runs only the subject");
  }
  const quick = values.quick;
  if (values.save && (only !== null || values.library !== undefined || quick)) {
    throw new Error("--save needs a whole-suite run: it refuses --only, --library and --quick");
  }
  return {
    command,
    only,
    libraries: list(values.library),
    rounds: values.rounds === undefined ? null : positiveInteger("rounds", values.rounds, DEFAULT_ROUNDS),
    quick,
    save: values.save,
    seed: values.seed === undefined ? randomSeed() : positiveInteger("seed", values.seed, 1),
    base: values.base ?? "HEAD",
  };
}

/**
 * Returns the rounds a run takes over `libraryCount` libraries: `--rounds` when given; otherwise one for a quick bench,
 * and for a full bench the fewest at or above `DEFAULT_ROUNDS` that let every library start equally often. `ab`
 * alternates two sides, so its default is `AB_ROUNDS` even when quick.
 */
export function resolveRounds(flags: Flags, libraryCount: number): number {
  if (flags.rounds !== null) {
    return flags.rounds;
  }
  if (flags.command === "ab") {
    return AB_ROUNDS;
  }
  if (flags.quick) {
    return QUICK_ROUNDS;
  }
  return Math.ceil(DEFAULT_ROUNDS / libraryCount) * libraryCount;
}

function defaultSeed(): number {
  return Math.floor(Math.random() * 2 ** 31) + 1;
}
