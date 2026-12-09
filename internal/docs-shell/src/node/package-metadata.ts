import { readFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

import type { PackageId, PackageMetadata } from "#package-ids";
import { PACKAGE_IDS } from "#package-ids";

/**
 * The module the shell imports each package's description and version from.
 */
export const PACKAGES_MODULE_ID = "virtual:docs-shell/packages";

const RESOLVED_ID = `\0${PACKAGES_MODULE_ID}`;

function packageJsonPath(repoRoot: string, id: PackageId): string {
  return path.join(repoRoot, "packages", id, "package.json");
}

/**
 * Reads the description and version of every published package from its `package.json` under `repoRoot`.
 */
export function readPackageMetadata(repoRoot: string): Record<PackageId, PackageMetadata> {
  const entries = PACKAGE_IDS.map((id): [PackageId, PackageMetadata] => {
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

      for (const packageId of PACKAGE_IDS) {
        this.addWatchFile(packageJsonPath(options.repoRoot, packageId));
      }

      return `export const packages = ${JSON.stringify(readPackageMetadata(options.repoRoot))};`;
    },
    name: "docs-shell-package-metadata",
    resolveId(id) {
      return id === PACKAGES_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
