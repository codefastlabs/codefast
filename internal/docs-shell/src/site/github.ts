import type { PackageId } from "#site/package-ids";

/**
 * The repository every GitHub link points into.
 *
 * @since 0.0.1
 */
export const GITHUB_REPOSITORY = "https://github.com/codefastlabs/codefast";

/**
 * The page where someone can sponsor the packages.
 */
export const SPONSOR_URL = "https://github.com/sponsors/codefastlabs";

/**
 * A link to a file in the repository at `ref`.
 *
 * @since 0.0.1
 */
export function githubBlobUrl(ref: string, path: string): string {
  return `${GITHUB_REPOSITORY}/blob/${ref}/${path}`;
}

/**
 * A link to a folder in the repository at `ref`.
 *
 * @since 0.0.1
 */
export function githubTreeUrl(ref: string, path: string): string {
  return `${GITHUB_REPOSITORY}/tree/${ref}/${path}`;
}

/**
 * The "Edit on GitHub" link: always `main`, since a release tag cannot take an edit.
 *
 * @since 0.0.1
 */
export function githubEditUrl(path: string): string {
  return `${GITHUB_REPOSITORY}/edit/main/${path}`;
}

/**
 * A package's folder on GitHub, on `main`.
 *
 * @since 0.0.1
 */
export function packageGithubUrl(id: PackageId): string {
  return `${GITHUB_REPOSITORY}/tree/main/packages/${id}`;
}
