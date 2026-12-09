/**
 * Every published package that has (or will have) a docs site, in the order the switcher, footer and hub list them.
 */
export const PACKAGE_IDS = ["ui", "tv", "theme", "di", "di-testing", "tracking", "cli", "typescript-config"] as const;

/**
 * The id of a published package: its folder under `packages/` and its site's subdomain.
 */
export type PackageId = (typeof PACKAGE_IDS)[number];

/**
 * What the shell shows of a package's own `package.json`.
 */
export interface PackageMetadata {
  /** `package.json#description`, shown verbatim wherever the shell describes the package. */
  readonly description: string;
  /** `package.json#version`. */
  readonly version: string;
}
