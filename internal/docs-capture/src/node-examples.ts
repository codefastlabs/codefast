import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";

import type { CapturedFile, CaptureTarget } from "#capture";

/**
 * The file an example runs from, inside its folder.
 *
 * @since 0.0.1
 */
export const EXAMPLE_ENTRY = "main.ts";

/**
 * The captured output beside an example's entry: everything it printed to stdout and stderr, in order.
 *
 * @since 0.0.1
 */
export const EXAMPLE_OUTPUT = "output.txt";

/**
 * Whether a folder under `examples/` is an example: a numbered name such as `07-real-world-web-app`.
 *
 * @since 0.0.1
 */
export const EXAMPLE_NAME: RegExp = /^\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Options for {@link nodeExamples}.
 *
 * @since 0.0.1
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
 *
 * @since 0.0.1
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
 *
 * @since 0.0.1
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
 * Options for {@link nodeScript}.
 *
 * @since 0.0.1
 */
export interface NodeScriptOptions {
  readonly name: string;
  /** The file what the script prints is written to, from `packageDir`. */
  readonly output: string;
  /** The folder the script runs from, from the repository root; its `node_modules` must hold `tsx`. */
  readonly packageDir: string;
  /** The script, from `packageDir`. */
  readonly script: string;
}

/**
 * A capture target that runs one script, as {@link nodeExamples} runs an example, and writes what it printed to a file.
 *
 * @since 0.0.1
 */
export function nodeScript(options: NodeScriptOptions): CaptureTarget {
  const file = path.posix.join(options.packageDir, options.output);

  return {
    existing: ({ repoRoot }) => (existsSync(path.join(repoRoot, file)) ? [file] : []),
    name: options.name,
    produce: async ({ repoRoot }) => {
      const packageDir = path.join(repoRoot, options.packageDir);
      const content = await runProgram(packageDir, path.join(packageDir, options.script), options.script);

      return [{ content, path: file }];
    },
  };
}

/**
 * Runs one example and returns what it printed.
 *
 * @throws When the example exits with a non-zero code or a signal.
 *
 * @since 0.0.1
 */
export async function runExample(packageDir: string, exampleDir: string): Promise<string> {
  return runProgram(packageDir, path.join(exampleDir, EXAMPLE_ENTRY), path.basename(exampleDir));
}

async function runProgram(packageDir: string, file: string, name: string): Promise<string> {
  const scratch = mkdtempSync(path.join(tmpdir(), "docs-capture-"));
  const outputFile = path.join(scratch, EXAMPLE_OUTPUT);
  const descriptor = openSync(outputFile, "w");
  let isOpen = true;

  try {
    const code = await new Promise<number | null>((resolve, reject) => {
      const child = spawn(process.execPath, ["--conditions=source", "--import", "tsx/esm", file], {
        cwd: packageDir,
        env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
        stdio: ["ignore", descriptor, descriptor],
      });

      child.on("error", reject);
      child.on("close", resolve);
    });

    closeSync(descriptor);
    isOpen = false;

    const output = readFileSync(outputFile, "utf8");

    if (code !== 0) {
      throw new Error(`${name} exited with ${String(code)}:\n${output}`);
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
 * The extension of the files an example's code is written in; its other files (`output.txt`, `README.md`) are not code.
 *
 * @since 0.0.1
 */
export const EXAMPLE_SOURCE_EXTENSION = ".ts";

/**
 * One file of an example's code.
 *
 * @since 0.0.1
 */
export interface ExampleSourceFile {
  /** The file's path inside the example's folder, with `/` separators, such as `composition/bootstrap.ts`. */
  readonly path: string;
  readonly source: string;
}

/**
 * An example as a docs page shows it: the files of its code and its captured output.
 *
 * @since 0.0.1
 */
export interface CapturedExample {
  /** The entry first, then the rest in the order {@link listExampleFiles} gives. */
  readonly files: ReadonlyArray<ExampleSourceFile>;
  /** The example's folder, from `displayRoot`, with `/` separators. */
  readonly folder: string;
  readonly output: string;
}

/**
 * Lists the code files of an example, as paths inside its folder: the entry first, then each folder's own files before
 * its subfolders, both by name.
 *
 * @remarks
 * Names compare by code unit, not locale, so the order is the same on every machine.
 *
 * @since 0.0.1
 */
export function listExampleFiles(exampleDir: string): Array<string> {
  const files: Array<string> = [];

  function walk(relative: string): void {
    const entries = readdirSync(path.join(exampleDir, relative), { withFileTypes: true }).toSorted((left, right) =>
      compareCodeUnits(left.name, right.name),
    );

    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith(EXAMPLE_SOURCE_EXTENSION)) {
        files.push(path.posix.join(relative, entry.name));
      }
    }

    for (const entry of entries) {
      if (entry.isDirectory()) {
        walk(path.posix.join(relative, entry.name));
      }
    }
  }

  walk("");

  return [EXAMPLE_ENTRY, ...files.filter((file) => file !== EXAMPLE_ENTRY)];
}

function compareCodeUnits(left: string, right: string): number {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
}

/**
 * Reads an example's code files and its committed output.
 *
 * @throws When the example has no entry, or no output yet: run `docs-capture` to write it.
 *
 * @since 0.0.1
 */
export function readCapturedExample(examplesDir: string, name: string, displayRoot: string): CapturedExample {
  const exampleDir = path.join(examplesDir, name);
  const entry = path.join(exampleDir, EXAMPLE_ENTRY);
  const outputFile = path.join(exampleDir, EXAMPLE_OUTPUT);

  if (!existsSync(entry)) {
    throw new Error(`No example "${name}": ${entry} does not exist`);
  }

  if (!existsSync(outputFile)) {
    throw new Error(`Example "${name}" has no captured output; run \`pnpm docs:capture\``);
  }

  return {
    files: listExampleFiles(exampleDir).map((file) => ({
      path: file,
      source: readFileSync(path.join(exampleDir, file), "utf8"),
    })),
    folder: path.relative(displayRoot, exampleDir).split(path.sep).join("/"),
    output: readFileSync(outputFile, "utf8"),
  };
}
