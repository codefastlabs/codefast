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
 * What the shell shows of a package's own `package.json`, and of the release its version came out in.
 *
 * @since 0.0.1
 */
export interface PackageMetadata {
  /** The other `@codefast/*` packages in `dependencies`, by folder name: installed with this one. */
  readonly dependencies: ReadonlyArray<string>;
  /** `package.json#description`, shown verbatim wherever the shell describes the package. */
  readonly description: string;
  /** `package.json#license`. */
  readonly license: string;
  /** `package.json#engines.node`, such as `>=24.15.0`. */
  readonly node: string;
  /** `peerDependencies` with their ranges; `optional` marks the ones `peerDependenciesMeta` makes optional. */
  readonly peers: ReadonlyArray<{ readonly name: string; readonly optional: boolean; readonly range: string }>;
  readonly release: PackageRelease;
  /** `package.json#version`. */
  readonly version: string;
}
