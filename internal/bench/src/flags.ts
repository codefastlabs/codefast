/** The command line every suite's bench script accepts: one table of commands, each with the flags it takes. */
import { parseArgs } from "node:util";

/**
 * The flags any command may take; each command accepts the subset its table entry lists.
 *
 * @since 0.0.0
 */
export type FlagName = "only" | "library" | "rounds" | "quick" | "seed" | "base" | "show" | "vs" | "json";

/**
 * What one command takes: its positional argument, if any, and its flags.
 *
 * @since 0.0.0
 */
export interface CommandSpec {
  /** The positional arguments' name in the usage line, whether they may be left out, and how many it takes. */
  readonly positional?: { readonly name: string; readonly optional: boolean; readonly max: number } | undefined;
  readonly flags: ReadonlyArray<FlagName>;
  readonly summary: string;
}

/**
 * A command's name.
 *
 * @since 0.0.0
 */
export type Command = "bench" | "check" | "ab" | "diff" | "list" | "profile";

/**
 * Every command, by name; `bench` is the default when the first argument names none.
 *
 * @since 0.0.0
 */
export const COMMANDS: Readonly<Record<Command, CommandSpec>> = {
  bench: {
    flags: ["only", "library", "rounds", "quick", "seed", "json"],
    summary: "time every library over several rounds and write a run file under bench-results/",
  },
  check: {
    flags: ["only", "library", "show", "json"],
    summary: "check every row on every library and compare digests with the subject's; times nothing",
  },
  ab: {
    positional: { name: "<id>[,<id>…]", optional: true, max: 1 },
    flags: ["rounds", "quick", "seed", "base", "json"],
    summary: "time the subject's working tree against its build at --base, alternating, with a verdict per row",
  },
  diff: {
    positional: { name: "<before-file> [<after-file>]", optional: true, max: 2 },
    flags: ["json"],
    summary: "compare two bench runs (default: the two newest): machine, versions, rows, and ratios that moved",
  },
  list: {
    flags: ["json"],
    summary: "list every scenario and the libraries that implement it",
  },
  profile: {
    positional: { name: "<id>", optional: false, max: 1 },
    flags: ["library", "vs", "seed", "json"],
    summary:
      "CPU-profile one row on one library (default: the subject), or beside a second with --vs, and list the library " +
      "and runtime functions its time goes to",
  },
};

/** Flags shared by every command. */
interface Common {
  /** Print the command's document as JSON on stdout instead of the text report. */
  readonly json: boolean;
}

/**
 * `bench`: time every library.
 *
 * @since 0.0.0
 */
export interface BenchInvocation extends Common {
  readonly command: "bench";
  /** Scenario ids to run, or `null` for all. */
  readonly only: ReadonlyArray<string> | null;
  /** Library names to run, or `null` for all; the run refuses a list without the subject. */
  readonly libraries: ReadonlyArray<string> | null;
  /** `--rounds`, or `null` for the default; `resolveRounds` settles it. */
  readonly rounds: number | null;
  readonly quick: boolean;
  readonly seed: number;
}

/**
 * `check`: verify without timing.
 *
 * @since 0.0.0
 */
export interface CheckInvocation extends Common {
  readonly command: "check";
  readonly only: ReadonlyArray<string> | null;
  readonly libraries: ReadonlyArray<string> | null;
  /** Report every library's digest of every row it checked. */
  readonly show: boolean;
  readonly seed: number;
}

/**
 * `ab`: the subject's working tree against a git ref.
 *
 * @since 0.0.0
 */
export interface AbInvocation extends Common {
  readonly command: "ab";
  /** Scenario ids to compare, or `null` for every row the subject implements. */
  readonly only: ReadonlyArray<string> | null;
  readonly rounds: number | null;
  readonly quick: boolean;
  readonly seed: number;
  /** The git ref built as the base side. */
  readonly base: string;
}

/**
 * `diff`: one bench run against another.
 *
 * @since 0.0.0
 */
export interface DiffInvocation extends Common {
  readonly command: "diff";
  /** The earlier run file, or `null` for the second newest under `bench-results/`. */
  readonly before: string | null;
  /** The later run file, or `null` for the newest under `bench-results/`. */
  readonly after: string | null;
}

/**
 * `list`: the suite's scenarios and who implements them.
 *
 * @since 0.0.0
 */
export interface ListInvocation extends Common {
  readonly command: "list";
}

/**
 * `profile`: one row on one library under the CPU profiler.
 *
 * @since 0.0.0
 */
export interface ProfileInvocation extends Common {
  readonly command: "profile";
  readonly id: string;
  /** The library to profile, or `null` for the subject. */
  readonly library: string | null;
  /** A second library to profile the row on beside the first, or `null` for one side. */
  readonly vs: string | null;
  readonly seed: number;
}

/**
 * A parsed command line.
 *
 * @since 0.0.0
 */
export type Invocation =
  | BenchInvocation
  | CheckInvocation
  | AbInvocation
  | DiffInvocation
  | ListInvocation
  | ProfileInvocation;

/**
 * The fewest rounds a bench takes when `--rounds` is not given.
 *
 * @since 0.0.0
 */
export const DEFAULT_ROUNDS = 5;

/**
 * Rounds `ab` takes when `--rounds` is not given: even, so each side goes first equally often.
 *
 * @since 0.0.0
 */
export const AB_ROUNDS = 6;

/**
 * Rounds a quick bench takes when `--rounds` is not given.
 *
 * @since 0.0.0
 */
export const QUICK_ROUNDS = 1;

function usageOf(name: Command, spec: CommandSpec): string {
  const { positional } = spec;
  const parts = [
    "bench",
    ...(name === "bench" ? [] : [name]),
    ...(positional === undefined ? [] : [positional.optional ? `[${positional.name}]` : positional.name]),
    ...spec.flags.map((flag) => `[--${flag}${VALUE_NAMES[flag] ?? ""}]`),
  ];
  return `  ${parts.join(" ")}`;
}

const VALUE_NAMES: Partial<Record<FlagName, string>> = {
  only: " <ids>",
  library: " <names>",
  rounds: " <n>",
  seed: " <n>",
  base: " <ref>",
  vs: " <name>",
};

/**
 * The usage printed with a command-line error: every command, its arguments and its flags.
 *
 * @since 0.0.0
 */
export const USAGE: string = [
  "usage:",
  ...Object.entries(COMMANDS).flatMap(([name, spec]) => [usageOf(name as Command, spec), `      ${spec.summary}`]),
  "",
  "Start with `bench list`: it names every row and says roughly how long each command takes. Every command prints",
  "one document, as JSON with --json; exit code 0 is success, 1 a failure found, 2 a wrong command line.",
].join("\n");

/**
 * Whether the command line asks for the usage: `--help`, `-h` or `help`, anywhere before a `--`.
 *
 * @since 0.0.0
 */
export function asksForHelp(argv: ReadonlyArray<string>): boolean {
  const end = argv.indexOf("--");
  return (end === -1 ? argv : argv.slice(0, end)).some((arg) => arg === "--help" || arg === "-h" || arg === "help");
}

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

function positiveInteger(name: string, value: string): number {
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error(`--${name} takes a positive integer, got "${value}"`);
  }
  return Number(value);
}

function isCommand(value: string | undefined): value is Command {
  return value !== undefined && Object.hasOwn(COMMANDS, value);
}

/**
 * Parses a suite's arguments.
 *
 * @throws Error on an unknown flag, a malformed value, a flag the command does not take, or a missing or extra
 * argument.
 *
 * @since 0.0.0
 */
export function parseFlags(argv: ReadonlyArray<string>, randomSeed: () => number = defaultSeed): Invocation {
  const { values, positionals } = parseArgs({
    // pnpm forwards a `--` separator verbatim wherever it was typed; no flag or id is `--`, so it carries nothing.
    args: argv.filter((value) => value !== "--"),
    allowPositionals: true,
    strict: true,
    options: {
      only: { type: "string" },
      library: { type: "string" },
      rounds: { type: "string" },
      quick: { type: "boolean" },
      seed: { type: "string" },
      base: { type: "string" },
      show: { type: "boolean" },
      vs: { type: "string" },
      json: { type: "boolean" },
    },
  });
  const [first, ...rest] = positionals;
  const command: Command = isCommand(first) ? first : "bench";
  const spec = COMMANDS[command];
  const extra = command === "bench" && !isCommand(first) ? positionals : rest;
  for (const flag of Object.keys(values) as Array<FlagName>) {
    if (!spec.flags.includes(flag)) {
      throw new Error(`--${flag} does not apply to ${command}`);
    }
  }
  const allowed = spec.positional?.max ?? 0;
  if (extra.length > allowed) {
    throw new Error(`Unexpected argument "${String(extra[allowed])}"`);
  }
  const positional = extra[0];
  if (spec.positional !== undefined && !spec.positional.optional && positional === undefined) {
    throw new Error(`${command} takes ${spec.positional.name}`);
  }
  const json = values.json ?? false;
  const seed = values.seed === undefined ? randomSeed() : positiveInteger("seed", values.seed);
  const rounds = values.rounds === undefined ? null : positiveInteger("rounds", values.rounds);
  const quick = values.quick ?? false;
  switch (command) {
    case "bench":
      return {
        command,
        only: list(values.only),
        libraries: list(values.library),
        rounds,
        quick,
        seed,
        json,
      };
    case "check":
      return {
        command,
        only: list(values.only),
        libraries: list(values.library),
        show: values.show ?? false,
        seed,
        json,
      };
    case "ab":
      return { command, only: list(positional), rounds, quick, seed, base: values.base ?? "HEAD", json };
    case "diff":
      return { command, before: extra[0] ?? null, after: extra[1] ?? null, json };
    case "list":
      return { command, json };
    case "profile": {
      const libraries = list(values.library);
      if (libraries !== null && libraries.length !== 1) {
        throw new Error("profile takes one library");
      }
      const vs = list(values.vs);
      if (vs !== null && vs.length !== 1) {
        throw new Error("--vs takes one library");
      }
      return { command, id: positional as string, library: libraries?.[0] ?? null, vs: vs?.[0] ?? null, seed, json };
    }
  }
}

/**
 * Returns the rounds a run takes over `libraryCount` libraries: `--rounds` when given; otherwise one for a quick bench,
 * and for a full bench the fewest at or above `DEFAULT_ROUNDS` that let every library start equally often. `ab`
 * alternates two sides, so its default is `AB_ROUNDS` even when quick.
 *
 * @since 0.0.0
 */
export function resolveRounds(invocation: BenchInvocation | AbInvocation, libraryCount: number): number {
  if (invocation.rounds !== null) {
    return invocation.rounds;
  }
  if (invocation.command === "ab") {
    return AB_ROUNDS;
  }
  if (invocation.quick) {
    return QUICK_ROUNDS;
  }
  return Math.ceil(DEFAULT_ROUNDS / libraryCount) * libraryCount;
}

function defaultSeed(): number {
  return Math.floor(Math.random() * 2 ** 31) + 1;
}
