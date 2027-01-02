import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import type { CaptureTarget } from "#capture";
import { jsonText } from "#json-text";
import { readRegions } from "#regions";
import { runTsc, TSC_VERSION } from "#tsc";

/**
 * Options for {@link compilerAnswers}.
 */
export interface CompilerAnswersOptions {
  readonly name: string;
  /** The file the answers are written to, from `packageDir`. */
  readonly output: string;
  /** The package the source imports by its name, from the repository root; its `tsconfig.json` sets the options. */
  readonly packageDir: string;
  /** The file whose regions are type-checked, from `packageDir`. */
  readonly source: string;
}

/**
 * What `tsc` made of each region of a file, as committed.
 */
export interface CompilerAnswers {
  /** The version of the `tsc` that ran. */
  readonly typescript: string;
  /** In the order the file marks the regions; `output` is empty for a region that compiles. */
  readonly answers: ReadonlyArray<{ readonly output: string; readonly region: string }>;
}

/**
 * A capture target that type-checks each region of a file as a file of its own, under that file's name, and writes what
 * `tsc` printed.
 *
 * @remarks
 * A page that shows a region shows the very text that was checked, so the lines the compiler names are the reader's.
 * The package resolves to its `src/`, so a capture needs no build.
 *
 * @throws When the source marks no region, or a region fails for a reason outside its own file.
 */
export function compilerAnswers(options: CompilerAnswersOptions): CaptureTarget {
  const file = path.posix.join(options.packageDir, options.output);

  return {
    existing: ({ repoRoot }) => (existsSync(path.join(repoRoot, file)) ? [file] : []),
    name: options.name,
    produce: async ({ repoRoot }) => {
      const packageDir = path.join(repoRoot, options.packageDir);
      const { regions } = readRegions(readFileSync(path.join(packageDir, options.source), "utf8"));

      if (regions.size === 0) {
        throw new Error(`${options.name}: ${options.source} marks no region`);
      }

      const answers = await Promise.all(
        [...regions].map(async ([region, code]) => ({
          output: await check(packageDir, path.basename(options.source), code),
          region,
        })),
      );
      const captured: CompilerAnswers = { typescript: TSC_VERSION, answers };

      return [{ content: jsonText(captured), path: file }];
    },
  };
}

async function check(packageDir: string, fileName: string, code: string): Promise<string> {
  const { name } = JSON.parse(readFileSync(path.join(packageDir, "package.json"), "utf8")) as { readonly name: string };
  const project = mkdtempSync(path.join(realpathSync(tmpdir()), "docs-capture-tsc-"));

  try {
    const installed = path.join(project, "node_modules", name);

    mkdirSync(path.dirname(installed), { recursive: true });
    symlinkSync(packageDir, installed, "dir");
    writeFileSync(path.join(project, fileName), `${code}\n`);
    writeFileSync(
      path.join(project, "tsconfig.json"),
      jsonText({
        extends: path.join(packageDir, "tsconfig.json"),
        // The package's own types are for its tests and its build, and a reader's file has neither.
        compilerOptions: { types: [] },
        files: [fileName],
        include: [],
      }),
    );

    const run = await runTsc(project);
    const output = run.output.trimEnd();
    // A line that is not indented opens a diagnostic; the indented ones under it go on with it.
    const foreign = output.split("\n").find((line) => /^\S/.test(line) && !line.startsWith(`${fileName}(`));

    if (foreign !== undefined || (run.code !== 0 && output === "")) {
      throw new Error(`tsc failed outside ${fileName}, with ${String(run.code)}:\n${output}`);
    }

    return output;
  } finally {
    rmSync(project, { force: true, recursive: true });
  }
}
