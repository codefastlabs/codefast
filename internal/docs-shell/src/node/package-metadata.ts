import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

// Types only: this file is loaded by docs-shell's own vitest.config.ts, which Node runs without the `source` condition,
// so a value import here would resolve to this package's dist/ and fail before it is built
// (tests/unit/vitest-config.test.ts fails on one).
import type { PackageId, PackageMetadata, PackageRelease } from "#package-ids";

/**
 * The module the shell imports each package's description and version from.
 *
 * @since 0.0.1
 */
export const PACKAGES_MODULE_ID = "virtual:docs-shell/packages";

const RESOLVED_ID = `\0${PACKAGES_MODULE_ID}`;

const SCOPE = "@codefast/";

function packageDir(repoRoot: string, id: PackageId): string {
  return path.join(repoRoot, "packages", id);
}

function stringRecord(value: unknown): Record<string, string> {
  if (typeof value !== "object" || value === null) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

/**
 * Whether the `## <version>` entry of a changesets changelog marks a change `**Breaking:**`.
 *
 * @since 0.0.1
 */
export function changelogMarksBreaking(changelog: string, version: string): boolean {
  const lines = changelog.split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);

  if (start === -1) {
    return false;
  }

  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));

  return (end === -1 ? rest : rest.slice(0, end)).some((line) => line.includes("**Breaking:**"));
}

/**
 * The day a release tag was made (`YYYY-MM-DD`), or `undefined` when the tag is not in this clone.
 */
function tagDate(repoRoot: string, tag: string): string | undefined {
  try {
    const date = execFileSync("git", ["for-each-ref", "--format=%(creatordate:short)", `refs/tags/${tag}`], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  } catch {
    return undefined;
  }
}

function readRelease(repoRoot: string, id: PackageId, version: string): PackageRelease {
  const changelogFile = path.join(packageDir(repoRoot, id), "CHANGELOG.md");
  const breaking = existsSync(changelogFile) && changelogMarksBreaking(readFileSync(changelogFile, "utf8"), version);

  return { breaking, date: tagDate(repoRoot, `${SCOPE}${id}@${version}`) };
}

/**
 * Reads what the shell shows of each package in `ids`: its `package.json` fields, and the date and breaking mark of the
 * release its version came out in, from the release tag and the changelog.
 *
 * @since 0.0.1
 */
export function readPackageMetadata(
  repoRoot: string,
  ids: ReadonlyArray<PackageId>,
): Record<PackageId, PackageMetadata> {
  const entries = ids.map((id): [PackageId, PackageMetadata] => {
    const file = path.join(packageDir(repoRoot, id), "package.json");
    const json: unknown = JSON.parse(readFileSync(file, "utf8"));
    const fields: Record<string, unknown> = typeof json === "object" && json !== null ? { ...json } : {};
    const { description, license, version } = fields;
    const node = stringRecord(fields.engines).node;

    if (
      typeof description !== "string" ||
      description === "" ||
      typeof version !== "string" ||
      typeof license !== "string" ||
      node === undefined
    ) {
      throw new Error(`${file}: the docs shell needs a "description", "version", "license" and "engines.node"`);
    }

    const peerMeta: Record<string, unknown> =
      typeof fields.peerDependenciesMeta === "object" && fields.peerDependenciesMeta !== null
        ? { ...fields.peerDependenciesMeta }
        : {};
    const peers = Object.entries(stringRecord(fields.peerDependencies)).map(([name, range]) => {
      const meta = peerMeta[name];

      return {
        name,
        optional: typeof meta === "object" && meta !== null && "optional" in meta && meta.optional === true,
        range,
      };
    });
    const dependencies = Object.keys(stringRecord(fields.dependencies))
      .filter((name) => name.startsWith(SCOPE))
      .map((name) => name.slice(SCOPE.length));

    return [
      id,
      { dependencies, description, license, node, peers, release: readRelease(repoRoot, id, version), version },
    ];
  });

  return Object.fromEntries(entries) as Record<PackageId, PackageMetadata>;
}

/**
 * Options for {@link packageMetadata}.
 *
 * @since 0.0.1
 */
export interface PackageMetadataOptions {
  /** The packages to read, normally `PACKAGE_IDS`. */
  readonly ids: ReadonlyArray<PackageId>;
  /** Absolute path of the repository root, which holds `packages/<id>/package.json`. */
  readonly repoRoot: string;
}

/**
 * Serves `virtual:docs-shell/packages`: each package's `package.json` facts and its current release, read at build
 * time, so `package.json`, the release tags and the changelogs stay the one source of them.
 *
 * @since 0.0.1
 */
export function packageMetadata(options: PackageMetadataOptions): Plugin {
  return {
    load(id) {
      if (id !== RESOLVED_ID) {
        return undefined;
      }

      for (const packageId of options.ids) {
        this.addWatchFile(path.join(packageDir(options.repoRoot, packageId), "package.json"));
      }

      return `export const packages = ${JSON.stringify(readPackageMetadata(options.repoRoot, options.ids))};`;
    },
    name: "docs-shell-package-metadata",
    resolveId(id) {
      return id === PACKAGES_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
