import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const TYPESCRIPT_PACKAGE = createRequire(import.meta.url).resolve("typescript/package.json");

const TYPESCRIPT = JSON.parse(readFileSync(TYPESCRIPT_PACKAGE, "utf8")) as {
  readonly bin: { readonly tsc: string };
  readonly version: string;
};

/**
 * The version of the `tsc` that {@link runTsc} runs: this package's own dependency.
 */
export const TSC_VERSION: string = TYPESCRIPT.version;

/**
 * How a run of `tsc` ended, and everything it printed.
 */
export interface TscRun {
  readonly code: number | null;
  readonly output: string;
}

/**
 * Type-checks the project in `cwd` by its `tsconfig.json`, with plain output.
 */
export async function runTsc(cwd: string): Promise<TscRun> {
  const tsc = path.join(path.dirname(TYPESCRIPT_PACKAGE), TYPESCRIPT.bin.tsc);

  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [tsc, "--project", "tsconfig.json", "--noEmit", "--pretty", "false"], {
      cwd,
    });
    let output = "";

    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      output += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      output += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code, output });
    });
  });
}
