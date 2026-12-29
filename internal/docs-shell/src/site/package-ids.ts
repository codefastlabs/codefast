/**
 * Every published package that has (or will have) a docs site, in the order the switcher, footer and hub list them.
 *
 * @since 0.0.1
 */
export const PACKAGE_IDS = ["ui", "tv", "theme", "di", "di-testing", "tracking", "cli", "typescript-config"] as const;

/**
 * The id of a published package: its folder under `packages/` and its site's subdomain.
 *
 * @since 0.0.1
 */
export type PackageId = (typeof PACKAGE_IDS)[number];

/**
 * The release a package's current version came out in, read from its release tag and changelog.
 *
 * @since 0.0.1
 */
export interface PackageRelease {
  /** Whether the version's changelog entry marks a change `**Breaking:**`. */
  readonly breaking: boolean;
  /** The day the `@codefast/<id>@<version>` tag was made, as `YYYY-MM-DD`; absent while the version is untagged. */
  readonly date?: string | undefined;
}

/**
 * The colors a palette gives the tokens that carry its hue, in one color scheme.
 *
 * @since 0.0.1
 */
export interface PaletteColors {
  readonly primary: string;
  readonly primaryForeground: string;
  readonly ring: string;
}

/**
 * One theme a package ships under `src/css/themes/<id>.css`, with its hue tokens in light and dark.
 *
 * @since 0.0.1
 */
export interface Palette {
  readonly dark: PaletteColors;
  /** The theme's file name without `.css`, such as `sky`. */
  readonly id: string;
  readonly light: PaletteColors;
}

/**
 * One `peerDependencies` entry of a package.
 *
 * @since 0.0.1
 */
export interface PackagePeer {
  readonly name: string;
  /** Whether `peerDependenciesMeta` makes the peer optional. */
  readonly optional: boolean;
  /** The range the package accepts, such as `>=19.0.0`. */
  readonly range: string;
}

/**
 * Every section a package's site may have, each at the address of its name.
 *
 * @since 0.0.4
 */
export const SITE_SECTIONS = ["api", "commands", "components", "examples", "guides", "presets"] as const;

/**
 * A section of a package's site: pages the package writes in a folder of its `docs/`, or pages the site builds from
 * data kept there.
 *
 * @since 0.0.1
 */
export type SiteSection = (typeof SITE_SECTIONS)[number];

/**
 * What the shell shows of a package: its own `package.json`, the release its version came out in, and what its folder
 * holds for its site.
 *
 * @since 0.0.1
 */
export interface PackageMetadata {
  /** The other `@codefast/*` packages in `dependencies`, by folder name: installed with this one. */
  readonly dependencies: ReadonlyArray<string>;
  /** `package.json#description`, shown verbatim wherever the shell describes the package. */
  readonly description: string;
  /** `package.json#exports` keys in the order the manifest lists them, such as `./button` or `./hooks/use-latest`. */
  readonly exports: ReadonlyArray<string>;
  /** `package.json#license`. */
  readonly license: string;
  /** `package.json#engines.node`, such as `>=24.15.0`. */
  readonly node: string;
  /** The themes under `src/css/themes/`, by file name; empty for a package that ships none. */
  readonly palettes: ReadonlyArray<Palette>;
  /** `peerDependencies` with their ranges. */
  readonly peers: ReadonlyArray<PackagePeer>;
  /** The records in the package's folder, by name, in the order its site lists them; a folder's name ends in `/`. */
  readonly records: ReadonlyArray<string>;
  readonly release: PackageRelease;
  /** The sections of the package's site, in the order of its tabs. */
  readonly sections: ReadonlyArray<SiteSection>;
  /** `package.json#version`. */
  readonly version: string;
}
