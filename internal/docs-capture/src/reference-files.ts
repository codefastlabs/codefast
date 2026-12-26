/** Where the generators write what a docs site shows beside its pages, and how the site reads it back. */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import type { CommandCapture, CommandReference, PresetReference } from "#model";

/**
 * The command reference, in a cli package's `docs/`.
 *
 * @since 0.0.1
 */
export const COMMANDS_FILE = "commands.json";

/**
 * The preset reference, in a typescript-config package's `docs/`.
 *
 * @since 0.0.1
 */
export const PRESETS_FILE = "presets.json";

/**
 * The folder of captured runs, in a package's `docs/`.
 *
 * @since 0.0.1
 */
export const CAPTURES_DIR = "captures";

/**
 * The file in a cli capture folder that lists the sample project and the runs, which is written by hand.
 *
 * @since 0.0.1
 */
export const CAPTURE_RUNS_FILE = "runs.json";

/**
 * What was read, and the files it came from, for a dev server to watch.
 *
 * @since 0.0.1
 */
export interface Captured<Data> {
  readonly data: Data;
  readonly files: ReadonlyArray<string>;
}

function readFileOf<Data>(file: string): Captured<Data> | undefined {
  return existsSync(file) ? { data: JSON.parse(readFileSync(file, "utf8")) as Data, files: [file] } : undefined;
}

/**
 * Reads a package's command reference from its `docs/`; `undefined` for a package without one.
 *
 * @since 0.0.1
 */
export function readCommandReference(docsDir: string): Captured<CommandReference> | undefined {
  return readFileOf(path.join(docsDir, COMMANDS_FILE));
}

/**
 * Reads a cli package's captured runs from its `docs/`, by file name without `.json`; none without a capture folder.
 *
 * @since 0.0.1
 */
export function readCommandCaptures(docsDir: string): Captured<Readonly<Record<string, CommandCapture>>> {
  const capturesDir = path.join(docsDir, CAPTURES_DIR);
  const names = existsSync(capturesDir)
    ? readdirSync(capturesDir)
        .filter((name) => name.endsWith(".json") && name !== CAPTURE_RUNS_FILE)
        .toSorted()
    : [];
  const files = names.map((name) => path.join(capturesDir, name));

  return {
    data: Object.fromEntries(
      files.map((file) => [path.basename(file, ".json"), JSON.parse(readFileSync(file, "utf8")) as CommandCapture]),
    ),
    files,
  };
}

/**
 * Reads a package's preset reference from its `docs/`; `undefined` for a package without one.
 *
 * @since 0.0.1
 */
export function readPresetReference(docsDir: string): Captured<PresetReference> | undefined {
  return readFileOf(path.join(docsDir, PRESETS_FILE));
}
