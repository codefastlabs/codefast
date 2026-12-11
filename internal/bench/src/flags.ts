/** The command line every suite's bench script accepts: one table of commands, each with the flags it takes. */
import { parseArgs } from "node:util";

/** The flags any command may take; each command accepts the subset its table entry lists. */
export type FlagName = "only" | "library" | "rounds" | "quick" | "save" | "seed" | "base" | "show" | "json";

/** What one command takes: its positional argument, if any, and its flags. */
export interface CommandSpec {
  /** The positional argument's name in the usage line, and whether it may be left out. */
  readonly positional?: { readonly name: string; readonly optional: boolean } | undefined;
  readonly flags: ReadonlyArray<FlagName>;
  readonly summary: string;
}

/** A command's name. */
export type Command = "bench" | "check" | "ab" | "diff" | "list" | "profile";

/** Every command, by name; `bench` is the default when the first argument names none. */
export const COMMANDS: Readonly<Record<Command, CommandSpec>> = {
  bench: {
    flags: ["only", "library", "rounds", "quick", "save", "seed", "json"],
    summary: "time every library over several rounds and write a run file; --save also commits the result",
  },
  check: {
    flags: ["only", "library", "show", "json"],
    summary: "check every row on every library, compare digests, and check the committed result; times nothing",
  },
  ab: {
    positional: { name: "<id>[,<id>…]", optional: true },
    flags: ["rounds", "quick", "seed", "base", "json"],
    summary: "time the subject's working tree against its build at --base, alternating, with a verdict per row",
  },
  diff: {
    positional: { name: "<run-file>", optional: true },
    flags: ["json"],
    summary: "compare a run file (default: the newest) with the committed result",
  },
  list: {
    flags: ["json"],
    summary: "list every scenario and the libraries that implement it",
  },
  profile: {
    positional: { name: "<id>", optional: false },
    flags: ["library", "seed", "json"],
    summary: "CPU-profile one row on one library (default: the subject) and list where its time goes",
  },
};

/** Flags shared by every command. */
interface Common {
  /** Print the command's document as JSON on stdout instead of the text report. */
  readonly json: boolean;
}

/** `bench`: time every library. */
export interface BenchInvocation extends Common {
  readonly command: "bench";
  /** Scenario ids to run, or `null` for all. */
  readonly only: ReadonlyArray<string> | null;
  /** Library names to run, or `null` for all; the run refuses a list without the subject. */
  readonly libraries: ReadonlyArray<string> | null;
  /** `--rounds`, or `null` for the default; `resolveRounds` settles it. */
  readonly rounds: number | null;
  readonly quick: boolean;
  readonly save: boolean;
  readonly seed: number;
}

/** `check`: verify without timing. */
export interface CheckInvocation extends Common {
  readonly command: "check";
  readonly only: ReadonlyArray<string> | null;
  readonly libraries: ReadonlyArray<string> | null;
  /** Report every library's digest of every row it checked. */
  readonly show: boolean;
  readonly seed: number;
}

/** `ab`: the subject's working tree against a git ref. */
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

/** `diff`: a run file against the committed result. */
export interface DiffInvocation extends Common {
  readonly command: "diff";
  /** The run file to compare, or `null` for the newest under `bench-results/`. */
  readonly run: string | null;
}

/** `list`: the suite's scenarios and who implements them. */
export interface ListInvocation extends Common {
  readonly command: "list";
}

/** `profile`: one row on one library under the CPU profiler. */
export interface ProfileInvocation extends Common {
  readonly command: "profile";
  readonly id: string;
  /** The library to profile, or `null` for the subject. */
  readonly library: string | null;
  readonly seed: number;
}

/** A parsed command line. */
export type Invocation =
  | BenchInvocation
  | CheckInvocation
  | AbInvocation
  | DiffInvocation
  | ListInvocation
  | ProfileInvocation;

/** The fewest rounds a bench takes when `--rounds` is not given. */
export const DEFAULT_ROUNDS = 5;

/** Rounds `ab` takes when `--rounds` is not given: even, so each side goes first equally often. */
export const AB_ROUNDS = 6;

/** Rounds a quick bench takes when `--rounds` is not given. */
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
};

/** The usage printed with a command-line error: every command, its arguments and its flags. */
export const USAGE: string = [
  "usage:",
  ...Object.entries(COMMANDS).flatMap(([name, spec]) => [usageOf(name as Command, spec), `      ${spec.summary}`]),
].join("\n");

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
      save: { type: "boolean" },
      seed: { type: "string" },
      base: { type: "string" },
      show: { type: "boolean" },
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
  const allowed = spec.positional === undefined ? 0 : 1;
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
    case "bench": {
      const save = values.save ?? false;
      if (save && (values.only !== undefined || values.library !== undefined || quick)) {
        throw new Error("--save needs a whole-suite run: it refuses --only, --library and --quick");
      }
      return {
        command,
        only: list(values.only),
        libraries: list(values.library),
        rounds,
        quick,
        save,
        seed,
        json,
      };
    }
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
      return { command, run: positional ?? null, json };
    case "list":
      return { command, json };
    case "profile": {
      const libraries = list(values.library);
      if (libraries !== null && libraries.length !== 1) {
        throw new Error("profile takes one library");
      }
      return { command, id: positional as string, library: libraries?.[0] ?? null, seed, json };
    }
  }
}

/**
 * Returns the rounds a run takes over `libraryCount` libraries: `--rounds` when given; otherwise one for a quick bench,
 * and for a full bench the fewest at or above `DEFAULT_ROUNDS` that let every library start equally often. `ab`
 * alternates two sides, so its default is `AB_ROUNDS` even when quick.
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
