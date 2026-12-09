import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";

import type { CapturedFile, CaptureTarget } from "#capture";

/**
 * The file an example runs from, inside its folder.
 */
export const EXAMPLE_ENTRY = "main.ts";

/**
 * The captured output beside an example's entry: everything it printed to stdout and stderr, in order.
 */
export const EXAMPLE_OUTPUT = "output.txt";

/**
 * Whether a folder under `examples/` is an example: a numbered name such as `07-real-world-web-app`.
 */
export const EXAMPLE_NAME: RegExp = /^\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Options for {@link nodeExamples}.
 */
export interface NodeExamplesOptions {
  /** The folder of examples, from the repository root, such as `packages/di/examples`. */
  readonly examplesDir: string;
  readonly name: string;
  /** The folder the examples run from, from the repository root; its `node_modules` must hold `tsx`. */
  readonly packageDir: string;
}

/**
 * Lists the examples in a folder, in numeric order.
 */
export function listExamples(examplesDir: string): Array<string> {
  return readdirSync(examplesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && EXAMPLE_NAME.test(entry.name))
    .filter((entry) => existsSync(path.join(examplesDir, entry.name, EXAMPLE_ENTRY)))
    .map((entry) => entry.name)
    .toSorted((left, right) => left.localeCompare(right, undefined, { numeric: true }));
}

/**
 * A capture target that runs each numbered example's `main.ts` and writes what it printed to `output.txt` beside it.
 *
 * @remarks
 * Examples run under the `source` condition, so workspace packages resolve to their `src/` and need no build, with
 * colour off. stdout and stderr share one file descriptor, so their lines keep the order they were written in.
 */
export function nodeExamples(options: NodeExamplesOptions): CaptureTarget {
  return {
    existing: ({ repoRoot }) =>
      listExamples(path.join(repoRoot, options.examplesDir))
        .map((name) => path.posix.join(options.examplesDir, name, EXAMPLE_OUTPUT))
        .filter((file) => existsSync(path.join(repoRoot, file))),
    name: options.name,
    produce: async ({ repoRoot }) => {
      const examplesDir = path.join(repoRoot, options.examplesDir);
      const names = listExamples(examplesDir);

      return mapWithLimit(names, availableParallelism(), async (name): Promise<CapturedFile> => {
        const content = await runExample(path.join(repoRoot, options.packageDir), path.join(examplesDir, name));

        return { content, path: path.posix.join(options.examplesDir, name, EXAMPLE_OUTPUT) };
      });
    },
  };
}

/**
 * Runs one example and returns what it printed.
 *
 * @throws When the example exits with a non-zero code or a signal.
 */
export async function runExample(packageDir: string, exampleDir: string): Promise<string> {
  const scratch = mkdtempSync(path.join(tmpdir(), "docs-capture-"));
  const outputFile = path.join(scratch, EXAMPLE_OUTPUT);
  const descriptor = openSync(outputFile, "w");
  let isOpen = true;

  try {
    const code = await new Promise<number | null>((resolve, reject) => {
      const child = spawn(
        process.execPath,
        ["--conditions=source", "--import", "tsx/esm", path.join(exampleDir, EXAMPLE_ENTRY)],
        {
          cwd: packageDir,
          env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
          stdio: ["ignore", descriptor, descriptor],
        },
      );

      child.on("error", reject);
      child.on("close", resolve);
    });

    closeSync(descriptor);
    isOpen = false;

    const output = readFileSync(outputFile, "utf8");

    if (code !== 0) {
      throw new Error(`${path.basename(exampleDir)} exited with ${String(code)}:\n${output}`);
    }

    return output;
  } finally {
    if (isOpen) {
      closeSync(descriptor);
    }

    rmSync(scratch, { force: true, recursive: true });
  }
}

async function mapWithLimit<Item, Result>(
  items: ReadonlyArray<Item>,
  limit: number,
  run: (item: Item) => Promise<Result>,
): Promise<Array<Result>> {
  const results: Array<Result> = [];
  let next = 0;

  async function worker(): Promise<void> {
    while (next < items.length) {
      const index = next;

      next += 1;
      results[index] = await run(items[index]!);
    }
  }

  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));

  return results;
}

/**
 * An example as a docs page shows it: its entry's source and its captured output.
 */
export interface CapturedExample {
  readonly output: string;
  readonly source: string;
  /** The entry file, from `displayRoot`, with `/` separators. */
  readonly sourcePath: string;
}

/**
 * Reads an example's entry and its committed output.
 *
 * @throws When the example has no entry, or no output yet: run `docs-capture` to write it.
 */
export function readCapturedExample(examplesDir: string, name: string, displayRoot: string): CapturedExample {
  const entry = path.join(examplesDir, name, EXAMPLE_ENTRY);
  const outputFile = path.join(examplesDir, name, EXAMPLE_OUTPUT);

  if (!existsSync(entry)) {
    throw new Error(`No example "${name}": ${entry} does not exist`);
  }

  if (!existsSync(outputFile)) {
    throw new Error(`Example "${name}" has no captured output; run \`pnpm docs:capture\``);
  }

  return {
    output: readFileSync(outputFile, "utf8"),
    source: readFileSync(entry, "utf8"),
    sourcePath: path.relative(displayRoot, entry).split(path.sep).join("/"),
  };
}
