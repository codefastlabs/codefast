import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import { readOutline } from "@internal/docs-api/outline";

import { categoryId, COMPONENTS_PATH, componentCategories, componentCount } from "#component-catalog";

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

/**
 * The URL paths of a component gallery: every component, then each component category, in outline order; empty
 * without an outline.
 *
 * @since 0.0.1
 */
export function galleryPaths(docsDir: string): Array<string> {
  const { apiOutline } = siteSources(docsDir);

  if (apiOutline === undefined) {
    return [];
  }

  const categories = componentCategories(readOutline(apiOutline).categories);

  return [COMPONENTS_PATH, ...categories.map((category) => `${COMPONENTS_PATH}/${categoryId(category.title)}`)];
}

/**
 * The facts a site's pages may name as `{{name}}`: `components`, how many components its API outline holds;
 * `palettes`, how many themes its package ships in `src/css/themes/`; and `examples`, how many numbered example folders
 * its package keeps in `examples/`; each only when the package has them.
 *
 * @since 0.0.1
 */
export function siteFacts(docsDir: string): Record<string, string> {
  const { apiOutline, examplesDir, packageDir } = siteSources(docsDir);
  const themesDir = path.join(packageDir, "src", "css", "themes");
  const components = apiOutline === undefined ? 0 : componentCount(readOutline(apiOutline).categories);
  const palettes = existsSync(themesDir) ? readdirSync(themesDir).filter((file) => file.endsWith(".css")).length : 0;
  const examples =
    examplesDir === undefined
      ? 0
      : readdirSync(examplesDir, { withFileTypes: true }).filter(
          (entry) => entry.isDirectory() && /^\d+-/.test(entry.name),
        ).length;

  return {
    ...(components === 0 ? {} : { components: String(components) }),
    ...(palettes === 0 ? {} : { palettes: String(palettes) }),
    ...(examples === 0 ? {} : { examples: String(examples) }),
  };
}
