/** Where a run's files go: one JSON per run under the git-ignored `bench-results/`, and nothing anywhere else. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import type { RunResult } from "#result";

/**
 * The git-ignored directory every run writes into, under the suite directory.
 *
 * @since 0.0.0
 */
export const RUNS_DIRECTORY = "bench-results";

/**
 * What a file under `bench-results/` holds, and the prefix of its name.
 *
 * @since 0.0.0
 */
export type RunFileKind = "run" | "ab";

/**
 * A file name's timestamp, from an ISO time, safe on every file system.
 *
 * @since 0.0.0
 */
export function fileStamp(createdAt: string): string {
  return createdAt.replaceAll(":", "-");
}

/**
 * Writes `document` as `bench-results/<kind>-<time>.json` and returns the file's path.
 *
 * @since 0.0.0
 */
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

/** A bench run's file name: `run-<time>.json`. */
const RUN_FILE = /^run-\d{4}-\d{2}-\d{2}T[\d-]+(?:\.\d+)?Z\.json$/;

/**
 * Returns the paths of every bench run under `bench-results/`, oldest first.
 *
 * @since 0.0.0
 */
export function runFiles(suiteDirectory: string): Array<string> {
  const directory = join(suiteDirectory, RUNS_DIRECTORY);
  if (!existsSync(directory)) {
    return [];
  }
  return readdirSync(directory)
    .filter((name) => RUN_FILE.test(name))
    .sort()
    .map((name) => join(directory, name));
}

/**
 * Reads a bench run file.
 *
 * @since 0.0.0
 */
export function readResult(path: string): RunResult {
  return JSON.parse(readFileSync(path, "utf8")) as RunResult;
}

/**
 * Returns the version of `packageName` as installed for the suite, or `"unknown"` when it cannot be found.
 *
 * @remarks Walks up `node_modules` from the suite directory, as Node resolves a bare specifier, and reads the package's
 * manifest directly, since a package's `exports` need not expose it.
 *
 * @since 0.0.0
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
