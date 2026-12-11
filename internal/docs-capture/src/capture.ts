import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * One file a capture target writes, with its path from the repository root.
 *
 * @since 0.0.0
 */
export interface CapturedFile {
  readonly content: string;
  readonly path: string;
}

/**
 * What a target is given when it runs.
 *
 * @since 0.0.0
 */
export interface CaptureContext {
  /** Absolute path of the repository root; every target path is relative to it. */
  readonly repoRoot: string;
}

/**
 * A generator whose output is committed: Node examples today, the cli command reference and the typescript-config
 * preset reference later.
 *
 * @since 0.0.0
 */
export interface CaptureTarget {
  /** The name `docs-capture <name>` selects it by. */
  readonly name: string;
  /** Every file the target owns that is on disk now, so one it no longer produces is found and removed. */
  readonly existing: (context: CaptureContext) => ReadonlyArray<string>;
  /** Produces every file the target owns from a fresh run. */
  readonly produce: (context: CaptureContext) => Promise<ReadonlyArray<CapturedFile>>;
}

/**
 * Why a file failed `--check`.
 *
 * @since 0.0.0
 */
export type CaptureProblemKind = "missing" | "nondeterministic" | "orphaned" | "stale";

/**
 * A file that failed `--check`, or that a write refused to write.
 *
 * @since 0.0.0
 */
export interface CaptureProblem {
  readonly kind: CaptureProblemKind;
  readonly path: string;
  readonly target: string;
}

/**
 * What a capture run did or found.
 *
 * @since 0.0.0
 */
export interface CaptureReport {
  /** Files that match a fresh run. */
  readonly current: number;
  readonly problems: ReadonlyArray<CaptureProblem>;
  /** Files written or removed; always empty under `check`. */
  readonly updated: ReadonlyArray<string>;
}

/**
 * Options for {@link runCapture}.
 *
 * @since 0.0.0
 */
export interface RunCaptureOptions {
  /** Reports drift instead of writing. */
  readonly check: boolean;
  readonly repoRoot: string;
  readonly targets: ReadonlyArray<CaptureTarget>;
}

/**
 * Runs each target twice and compares the runs, then writes the output (or, under `check`, compares it with the
 * committed files).
 *
 * @remarks
 * Output that differs between two runs is never written: the fix belongs in the source that printed it, never in a
 * normalizer here.
 *
 * @since 0.0.0
 */
export async function runCapture(options: RunCaptureOptions): Promise<CaptureReport> {
  const context: CaptureContext = { repoRoot: options.repoRoot };
  const problems: Array<CaptureProblem> = [];
  const updated: Array<string> = [];
  let current = 0;

  for (const target of options.targets) {
    const [first, second] = await Promise.all([target.produce(context), target.produce(context)]);
    const secondByPath = new Map(second.map((file) => [file.path, file.content]));
    const produced = new Set<string>();

    for (const file of first) {
      produced.add(file.path);

      if (secondByPath.get(file.path) !== file.content) {
        problems.push({ kind: "nondeterministic", path: file.path, target: target.name });

        continue;
      }

      const absolute = path.join(options.repoRoot, file.path);
      const committed = existsSync(absolute) ? readFileSync(absolute, "utf8") : undefined;

      if (committed === file.content) {
        current += 1;
      } else if (options.check) {
        problems.push({ kind: committed === undefined ? "missing" : "stale", path: file.path, target: target.name });
      } else {
        mkdirSync(path.dirname(absolute), { recursive: true });
        writeFileSync(absolute, file.content);
        updated.push(file.path);
      }
    }

    for (const file of target.existing(context)) {
      if (produced.has(file)) {
        continue;
      }

      if (options.check) {
        problems.push({ kind: "orphaned", path: file, target: target.name });
      } else {
        rmSync(path.join(options.repoRoot, file));
        updated.push(file);
      }
    }
  }

  return { current, problems, updated };
}

const PROBLEM_TEXT: Readonly<Record<CaptureProblemKind, string>> = {
  missing: "not captured yet",
  nondeterministic: "differs between two runs; make its source deterministic",
  orphaned: "no longer produced by any source",
  stale: "differs from a fresh run",
};

/**
 * One line per problem, for the terminal.
 *
 * @since 0.0.0
 */
export function describeProblems(problems: ReadonlyArray<CaptureProblem>): string {
  return problems.map((problem) => `${problem.path}: ${PROBLEM_TEXT[problem.kind]} (${problem.target})`).join("\n");
}
