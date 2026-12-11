import { existsSync } from "node:fs";
import path from "node:path";

import { readOutline } from "@internal/docs-api/outline";

/**
 * The file name of a package's API outline, beside its pages in `docs/`.
 *
 * @since 0.0.1
 */
export const API_OUTLINE_FILE = "api.json";

/**
 * Generated content a package site shows beside its authored pages, found by convention from its `docs/` folder.
 *
 * @since 0.0.1
 */
export interface SiteSources {
  /** The API outline, when the package has one: the site then builds an API tab from the package's `dist/`. */
  readonly apiOutline?: string | undefined;
  /** The package's `examples/`, when it has one: pages may then show `<Example>`. */
  readonly examplesDir?: string | undefined;
  /** The package directory: the parent of `docs/`. */
  readonly packageDir: string;
}

/**
 * Finds a site's generated sources: `docs/api.json` and the package's `examples/`, both optional.
 *
 * @since 0.0.1
 */
export function siteSources(docsDir: string): SiteSources {
  const packageDir = path.dirname(path.resolve(docsDir));
  const apiOutline = path.join(docsDir, API_OUTLINE_FILE);
  const examplesDir = path.join(packageDir, "examples");

  return {
    apiOutline: existsSync(apiOutline) ? apiOutline : undefined,
    examplesDir: existsSync(examplesDir) ? examplesDir : undefined,
    packageDir,
  };
}

/**
 * The URL paths of a site's API overview and pages, in outline order; empty without an outline.
 *
 * @since 0.0.1
 */
export function apiPaths(docsDir: string): Array<string> {
  const { apiOutline } = siteSources(docsDir);

  if (apiOutline === undefined) {
    return [];
  }

  const slugs = readOutline(apiOutline).categories.flatMap((category) => category.pages.map((page) => page.slug));

  return ["/api", ...slugs.map((slug) => `/api/${slug}`)];
}
