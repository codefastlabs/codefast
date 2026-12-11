/** Where a run's files go: one JSON per run, and the committed pair `--save` writes. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { format } from "oxfmt";

import { renderMarkdownReport } from "#report";
import type { RunResult } from "#result";

/** The git-ignored directory every run writes into, under the suite directory. */
export const RUNS_DIRECTORY = "bench-results";

/** The committed result `--save` writes, and the page rendered from it. */
export const RESULT_FILE = "results.json";
export const PAGE_FILE = "RESULTS.md";

/** Formats a generated file with the repo's settings, so `pnpm format` leaves it alone. */
async function formatted(fileName: string, source: string): Promise<string> {
  const result = await format(fileName, source, { printWidth: 120, proseWrap: "always" });
  if (result.errors.length > 0) {
    throw new Error(`oxfmt could not format ${fileName}: ${result.errors.map((error) => error.message).join("; ")}`);
  }
  return result.code;
}

/** What a file under `bench-results/` holds, and the prefix of its name. */
export type RunFileKind = "run" | "ab";

/** A file name's timestamp, from an ISO time, safe on every file system. */
export function fileStamp(createdAt: string): string {
  return createdAt.replaceAll(":", "-");
}

/** Writes `document` as `bench-results/<kind>-<time>.json` and returns the file's path. */
export function writeRunFile(
  suiteDirectory: string,
  kind: RunFileKind,
  document: { readonly createdAt: string },
): string {
  const directory = join(suiteDirectory, RUNS_DIRECTORY);
  mkdirSync(directory, { recursive: true });
  const path = join(directory, `${kind}-${fileStamp(document.createdAt)}.json`);
  writeFileSync(path, `${JSON.stringify(document)}\n`);
  return path;
}

/** A bench run's file: `run-<time>.json`, or the bare `<time>.json` runs were written as before kinds had prefixes. */
const RUN_FILE = /^(?:run-)?\d{4}-\d{2}-\d{2}T[\d-]+(?:\.\d+)?Z\.json$/;

/** Returns the path of the newest bench run under `bench-results/`, or `null` when there is none. */
export function newestRunFile(suiteDirectory: string): string | null {
  const directory = join(suiteDirectory, RUNS_DIRECTORY);
  if (!existsSync(directory)) {
    return null;
  }
  const stamp = (name: string): string => name.replace(/^run-/, "");
  const newest = readdirSync(directory)
    .filter((name) => RUN_FILE.test(name))
    .sort((left, right) => stamp(left).localeCompare(stamp(right)))
    .at(-1);
  return newest === undefined ? null : join(directory, newest);
}

/** Reads a result file: the committed `results.json` or a run under `bench-results/`. */
export function readResult(path: string): RunResult {
  return JSON.parse(readFileSync(path, "utf8")) as RunResult;
}

/** Reads the suite's committed result, or `null` when it has saved none. */
export function readCommittedResult(suiteDirectory: string): RunResult | null {
  const path = join(suiteDirectory, RESULT_FILE);
  return existsSync(path) ? readResult(path) : null;
}

/**
 * Returns why the committed `RESULTS.md` is not the render of the committed `results.json`, or `null` when it is or
 * the suite has saved no result yet.
 */
export async function checkSavedPage(suiteDirectory: string): Promise<string | null> {
  const resultPath = join(suiteDirectory, RESULT_FILE);
  if (!existsSync(resultPath)) {
    return null;
  }
  const result = readResult(resultPath);
  const expected = await formatted(PAGE_FILE, renderMarkdownReport(result));
  const pagePath = join(suiteDirectory, PAGE_FILE);
  const actual = existsSync(pagePath) ? readFileSync(pagePath, "utf8") : "";
  return actual === expected ? null : `${PAGE_FILE} is not the render of ${RESULT_FILE}; rerun bench --save`;
}

/** Writes the suite's committed `results.json` and `RESULTS.md` from the run; returns both paths. */
export async function saveResult(suiteDirectory: string, result: RunResult): Promise<[string, string]> {
  const resultPath = join(suiteDirectory, RESULT_FILE);
  const pagePath = join(suiteDirectory, PAGE_FILE);
  writeFileSync(resultPath, await formatted(RESULT_FILE, JSON.stringify(result)));
  writeFileSync(pagePath, await formatted(PAGE_FILE, renderMarkdownReport(result)));
  return [resultPath, pagePath];
}

/**
 * Returns the version of `packageName` as installed for the suite, or `"unknown"` when it cannot be found.
 *
 * @remarks Walks up `node_modules` from the suite directory, as Node resolves a bare specifier, and reads the package's
 * manifest directly, since a package's `exports` need not expose it.
 */
export function readInstalledVersion(suiteDirectory: string, packageName: string): string {
  let directory = suiteDirectory;
  for (;;) {
    const manifest = join(directory, "node_modules", packageName, "package.json");
    if (existsSync(manifest)) {
      const { version } = JSON.parse(readFileSync(manifest, "utf8")) as { version?: unknown };
      return typeof version === "string" ? version : "unknown";
    }
    const parent = dirname(directory);
    if (parent === directory) {
      return "unknown";
    }
    directory = parent;
  }
}
