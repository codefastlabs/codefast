import { readFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

// Types only: this file is loaded by docs-shell's own vitest.config.ts, which Node runs without the `source` condition,
// so a value import here would resolve to this package's dist/ and fail before it is built
// (tests/unit/vitest-config.test.ts fails on one).
import type { PackageId, PackageMetadata } from "#package-ids";

/**
 * The module the shell imports each package's description and version from.
 */
export const PACKAGES_MODULE_ID = "virtual:docs-shell/packages";

const RESOLVED_ID = `\0${PACKAGES_MODULE_ID}`;

function packageJsonPath(repoRoot: string, id: PackageId): string {
  return path.join(repoRoot, "packages", id, "package.json");
}

/**
 * Reads the description and version of each package in `ids` from its `package.json` under `repoRoot`.
 */
export function readPackageMetadata(
  repoRoot: string,
  ids: ReadonlyArray<PackageId>,
): Record<PackageId, PackageMetadata> {
  const entries = ids.map((id): [PackageId, PackageMetadata] => {
    const file = packageJsonPath(repoRoot, id);
    const json: unknown = JSON.parse(readFileSync(file, "utf8"));
    const fields: { description?: unknown; version?: unknown } = typeof json === "object" && json !== null ? json : {};

    if (typeof fields.description !== "string" || fields.description === "" || typeof fields.version !== "string") {
      throw new Error(`${file}: the docs shell needs a "description" and a "version"`);
    }

    return [id, { description: fields.description, version: fields.version }];
  });

  return Object.fromEntries(entries) as Record<PackageId, PackageMetadata>;
}

/**
 * Options for {@link packageMetadata}.
 */
export interface PackageMetadataOptions {
  /** The packages to read, normally `PACKAGE_IDS`. */
  readonly ids: ReadonlyArray<PackageId>;
  /** Absolute path of the repository root, which holds `packages/<id>/package.json`. */
  readonly repoRoot: string;
}

/**
 * Serves `virtual:docs-shell/packages`: each package's description and version, read from its `package.json` at build
 * time, so `package.json` stays the one source of that text and only those two fields reach the browser.
 */
export function packageMetadata(options: PackageMetadataOptions): Plugin {
  return {
    load(id) {
      if (id !== RESOLVED_ID) {
        return undefined;
      }

      for (const packageId of options.ids) {
        this.addWatchFile(packageJsonPath(options.repoRoot, packageId));
      }

      return `export const packages = ${JSON.stringify(readPackageMetadata(options.repoRoot, options.ids))};`;
    },
    name: "docs-shell-package-metadata",
    resolveId(id) {
      return id === PACKAGES_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
