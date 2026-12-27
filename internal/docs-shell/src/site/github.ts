import { GITHUB_REPOSITORY } from "#site/site-config";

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
