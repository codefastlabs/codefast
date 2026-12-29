import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

// Types only: this file is loaded by docs-shell's own vitest.config.ts, which Node runs without the `source` condition,
// so a value import here would resolve to this package's dist/ and fail before it is built
// (tests/unit/vitest-config.test.ts fails on one).
import type {
  PackageId,
  PackageMetadata,
  PackagePeer,
  PackageRelease,
  Palette,
  PaletteColors,
  SiteSection,
} from "#site/package-ids";

/** The module the shell imports each package's description and version from. */
const PACKAGES_MODULE_ID = "virtual:docs-shell/packages";

const RESOLVED_ID = `\0${PACKAGES_MODULE_ID}`;

const SCOPE = "@codefast/";

/** The records a package can keep beside its code, in the order its site lists them. */
const RECORDS: ReadonlyArray<string> = ["README.md", "DECISIONS.md", "ARCHITECTURE.md", "spec/", "CHANGELOG.md"];

/** What in a package's `docs/` gives its site each section, in the order of the tabs. */
const SECTION_SOURCES: ReadonlyArray<readonly [section: SiteSection, source: string]> = [
  ["guides", "en/guides/index.mdx"],
  ["examples", "en/examples/index.mdx"],
  ["components", "en/components/"],
  ["commands", "commands.json"],
  ["presets", "presets.json"],
  ["api", "api.json"],
];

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

function themesDir(repoRoot: string, id: PackageId): string {
  return path.join(packageDir(repoRoot, id), "src", "css", "themes");
}

/**
 * The CSS without its `/* … *\/` comments; an unclosed comment runs to the end.
 */
function withoutComments(css: string): string {
  let source = "";
  let from = 0;

  // One pass with indexOf: a lazy `/\*[\s\S]*?\*\//` backtracks polynomially on many unclosed `/*`.
  while (from < css.length) {
    const open = css.indexOf("/*", from);

    if (open === -1) {
      return source + css.slice(from);
    }

    source += css.slice(from, open);

    const close = css.indexOf("*/", open + 2);

    if (close === -1) {
      return source;
    }

    from = close + 2;
  }

  return source;
}

/**
 * The custom properties of a theme's top-level `selector {` rule: one that opens a line, so `:root.dark {` or
 * `html:root {` is not taken for `:root {`, with comments dropped first, so a commented-out declaration or a note inside
 * one is never read as a value.
 */
function declarationsOf(css: string, selector: string): Map<string, string> {
  const source = withoutComments(css);
  const opening = new RegExp(`^${RegExp.escape(selector)} \\{`, "m").exec(source);
  const start = opening?.index ?? -1;
  const end = start === -1 ? -1 : source.indexOf("}", start);
  const block = start === -1 || end === -1 ? "" : source.slice(start, end);

  return new Map(
    [...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((match): [string, string] => [
      match[1] ?? "",
      (match[2] ?? "").trim(),
    ]),
  );
}

function paletteColors(tokens: ReadonlyMap<string, string>, fallback?: PaletteColors): PaletteColors | undefined {
  const primary = tokens.get("--primary") ?? fallback?.primary;
  const primaryForeground = tokens.get("--primary-foreground") ?? fallback?.primaryForeground;
  const ring = tokens.get("--ring") ?? fallback?.ring;

  return primary === undefined || primaryForeground === undefined || ring === undefined
    ? undefined
    : { primary, primaryForeground, ring };
}

/**
 * Reads a theme file's hue tokens: `--primary`, `--primary-foreground` and `--ring` from its `:root` block for light,
 * and its `.dark` block for dark, where a token the dark block omits keeps its light value. Both are top-level rules
 * whose selector opens a line, as every theme under `src/css/themes/` writes them.
 *
 * @throws Error naming the theme when its `:root` block lacks one of the three tokens.
 *
 * @since 0.0.1
 */
export function readPalette(id: string, css: string): Palette {
  const light = paletteColors(declarationsOf(css, ":root"));

  if (light === undefined) {
    throw new Error(`theme "${id}": :root needs --primary, --primary-foreground and --ring`);
  }

  return { dark: paletteColors(declarationsOf(css, ".dark"), light) ?? light, id, light };
}

function readPalettes(repoRoot: string, id: PackageId): Array<Palette> {
  const dir = themesDir(repoRoot, id);

  if (!existsSync(dir)) {
    return [];
  }

  return readdirSync(dir)
    .filter((file) => file.endsWith(".css"))
    .toSorted()
    .map((file) => readPalette(file.slice(0, -".css".length), readFileSync(path.join(dir, file), "utf8")));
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
  const tag = `${SCOPE}${id}@${version}`;

  return { breaking, date: tagDate(repoRoot, tag) };
}

/**
 * What a package's folder holds for its site: the records beside its code, and the sections its `docs/` gives.
 *
 * @since 0.0.1
 */
export function readSiteParts(dir: string): Pick<PackageMetadata, "records" | "sections"> {
  return {
    records: RECORDS.filter((name) => existsSync(path.join(dir, name))),
    sections: SECTION_SOURCES.filter(([, source]) => existsSync(path.join(dir, "docs", source))).map(
      ([section]) => section,
    ),
  };
}

function readFields(
  repoRoot: string,
  id: PackageId,
): { readonly fields: Record<string, unknown>; readonly file: string } {
  const file = path.join(packageDir(repoRoot, id), "package.json");
  const json: unknown = JSON.parse(readFileSync(file, "utf8"));

  return { fields: typeof json === "object" && json !== null ? { ...json } : {}, file };
}

function peersOf(fields: Readonly<Record<string, unknown>>): Array<PackagePeer> {
  const meta = fields.peerDependenciesMeta;
  const peerMeta: Record<string, unknown> = typeof meta === "object" && meta !== null ? { ...meta } : {};

  return Object.entries(stringRecord(fields.peerDependencies)).map(([name, range]) => {
    const entry = peerMeta[name];

    return {
      name,
      optional: typeof entry === "object" && entry !== null && "optional" in entry && entry.optional === true,
      range,
    };
  });
}

/**
 * Reads each package's `peerDependencies` alone, by package name (`@codefast/<id>`), for build steps that need no
 * release facts.
 *
 * @since 0.0.1
 */
export function readPackagePeers(
  repoRoot: string,
  ids: ReadonlyArray<PackageId>,
): ReadonlyMap<string, ReadonlyArray<PackagePeer>> {
  return new Map(ids.map((id) => [`${SCOPE}${id}`, peersOf(readFields(repoRoot, id).fields)]));
}

/**
 * Reads what the shell shows of each package in `ids`: its `package.json` fields, the date and breaking mark of the
 * release its version came out in, from the release tag and the changelog, and what its folder holds for its site.
 *
 * @since 0.0.4
 */
export function readPackageMetadata(
  repoRoot: string,
  ids: ReadonlyArray<PackageId>,
): Record<PackageId, PackageMetadata> {
  const entries = ids.map((id): [PackageId, PackageMetadata] => {
    const { fields, file } = readFields(repoRoot, id);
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

    const peers = peersOf(fields);
    const dependencies = Object.keys(stringRecord(fields.dependencies))
      .filter((name) => name.startsWith(SCOPE))
      .map((name) => name.slice(SCOPE.length));
    const exports = typeof fields.exports === "object" && fields.exports !== null ? Object.keys(fields.exports) : [];

    return [
      id,
      {
        dependencies,
        description,
        exports,
        license,
        node,
        palettes: readPalettes(repoRoot, id),
        peers,
        release: readRelease(repoRoot, id, version),
        version,
        ...readSiteParts(packageDir(repoRoot, id)),
      },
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
 * Serves `virtual:docs-shell/packages`: each package's `package.json` facts, its current release and what its folder
 * holds for its site, read at build time, so the package's own files and release tags stay the one source of them.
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

        const themes = themesDir(options.repoRoot, packageId);

        // Each theme file, not the folder: a watched folder becomes an import Vite cannot resolve in dev.
        for (const file of existsSync(themes) ? readdirSync(themes).filter((name) => name.endsWith(".css")) : []) {
          this.addWatchFile(path.join(themes, file));
        }
      }

      return `export const packages = ${JSON.stringify(readPackageMetadata(options.repoRoot, options.ids))};`;
    },
    name: "docs-shell-package-metadata",
    resolveId(id) {
      return id === PACKAGES_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
