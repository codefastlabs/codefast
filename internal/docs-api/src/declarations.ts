/** Reads a package's declarations, built or emitted from `src/` in memory, so a dev server needs no build. */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { API } from "typescript/sync";

/**
 * Files a caller holds in memory, by absolute path, read before the ones on disk.
 *
 * @since 0.0.0
 */
export type FileOverlay = ReadonlyMap<string, string>;

/**
 * Emits a package's declarations and declaration maps from `src/` with its build config, writing nothing.
 *
 * @remarks
 * The result also holds the package's manifest without its `source` condition, so a `#` specifier in an emitted
 * declaration resolves to another emitted one, as it does for a consumer. A type error does not stop the emit: a file is
 * often broken mid-edit.
 *
 * @returns The files a build would leave in `dist/`, and that manifest, by absolute path.
 *
 * @throws Error when the type server opens no project for the package's `tsconfig.build.json`.
 *
 * @since 0.0.0
 */
export function emitDeclarations(api: API, packageDir: string): FileOverlay {
  const configFile = path.join(packageDir, "tsconfig.build.json");
  const program = api.createSnapshot({ openProjects: [configFile] }).getConfiguredProject(configFile)?.program;

  if (program === undefined) {
    throw new Error(`docs-api: the type server opened no project for ${configFile}`);
  }

  const { outputFiles } = program.getDeclarationEmit(program.getRootFileNames());
  const manifestFile = path.join(packageDir, "package.json");
  const manifest: unknown = JSON.parse(readFileSync(manifestFile, "utf8"), (key, value: unknown) =>
    key === "source" ? undefined : value,
  );

  return new Map([
    ...[...outputFiles].map(([file, { text }]) => [file, text] as const),
    [manifestFile, JSON.stringify(manifest)],
  ]);
}

/**
 * Reads a file from the overlay, or from disk when the overlay does not hold it; `undefined` when neither does.
 *
 * @since 0.0.0
 */
export function readOverlaid(file: string, overlay: FileOverlay): string | undefined {
  return overlay.get(file) ?? (existsSync(file) ? readFileSync(file, "utf8") : undefined);
}
