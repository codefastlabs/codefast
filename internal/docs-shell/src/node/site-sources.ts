import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { readOutline } from "@internal/docs-api/outline";
import { countWord } from "@internal/docs-content/facts";

import {
  categoryId,
  COMPONENTS_FOLDER,
  COMPONENTS_PATH,
  componentCategories,
  componentCount,
  componentDemo,
} from "#component-catalog";
import { PRESETS_FILE } from "#node/presets";
import { CONSENT_MAX_AGE_DAYS } from "#preferences";
import { EXAMPLE_ITEMS, OPT_IN_REGIONS, STORED_ITEMS } from "#privacy-facts";
import type { SiteId } from "#site-origin";

/**
 * The file name of a package's API outline, beside its pages in `docs/`.
 *
 * @since 0.0.1
 */
export const API_OUTLINE_FILE = "api.json";

/**
 * The one folder a site's authored pages come from: `packages/<pkg>/docs/`, or the hub's own `apps/hub/docs/`.
 *
 * @since 0.0.1
 */
export function siteDocsDir(repoRoot: string, site: SiteId): string {
  return site === "hub" ? path.join(repoRoot, "apps/hub/docs") : path.join(repoRoot, "packages", site, "docs");
}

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
 * What keeps a component gallery's pages in step with its API outline: each component has its page at
 * `docs/components/<category id>/<slug>.mdx` and its demo at `docs/demos/<slug>-demo.tsx`, and each category folder
 * holds only its own components' pages. Empty when they are in step, or without an outline.
 *
 * @since 0.0.1
 */
export function componentPageProblems(docsDir: string): Array<string> {
  const { apiOutline } = siteSources(docsDir);

  if (apiOutline === undefined) {
    return [];
  }

  const problems: Array<string> = [];
  const componentsDir = path.join(docsDir, COMPONENTS_FOLDER);
  const expected = new Set<string>();

  for (const category of componentCategories(readOutline(apiOutline).categories)) {
    for (const page of category.pages) {
      const file = path.join(COMPONENTS_FOLDER, categoryId(category.title), `${page.slug}.mdx`);
      const demo = path.join("demos", `${componentDemo(page.slug)}.tsx`);

      expected.add(file);

      if (!existsSync(path.join(docsDir, file))) {
        problems.push(`${page.title} has no page at docs/${file}`);
      }

      if (!existsSync(path.join(docsDir, demo))) {
        problems.push(`${page.title} has no demo at docs/${demo}`);
      }
    }
  }

  const found = existsSync(componentsDir)
    ? readdirSync(componentsDir, { recursive: true, encoding: "utf8" })
        .filter((file) => file.endsWith(".mdx"))
        .map((file) => path.join(COMPONENTS_FOLDER, file))
    : [];

  for (const file of found) {
    if (!expected.has(file)) {
      problems.push(`docs/${file} is no component of its category in ${API_OUTLINE_FILE}`);
    }
  }

  return problems;
}

function readPresetEntries(docsDir: string): ReadonlyArray<{ readonly overlays?: string }> {
  const file = path.join(docsDir, PRESETS_FILE);

  return existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as { readonly presets: ReadonlyArray<{ readonly overlays?: string }> })
        .presets
    : [];
}

/**
 * What the sites keep in a visitor's browser and for how long, the same on every site, as the privacy page states it.
 */
function privacyFacts(): Record<string, string> {
  const cookies = STORED_ITEMS.filter((item) => item.where === "Cookie").length;

  return {
    consentDays: String(CONSENT_MAX_AGE_DAYS),
    cookies: countWord(cookies),
    exampleItems: countWord(EXAMPLE_ITEMS.length),
    optInRegions: OPT_IN_REGIONS,
    storageKeys: countWord(STORED_ITEMS.length - cookies),
  };
}

/**
 * The facts a site's pages may name as `{{name}}`: `components`, how many components its API outline holds;
 * `palettes`, how many themes its package ships in `src/css/themes/`; `examples`, how many numbered example folders
 * its package keeps in `examples/`; and, in words up to ten, `presetFiles`, how many files its preset reference holds,
 * and `presets`, how many of them are no build overlay; each only when the package has them.
 *
 * @remarks
 * Every site also has what the privacy page states: `consentDays`, how long a choice holds, `optInRegions`, where the
 * law asks for one first, and, in words up to ten, how many `cookies` and `storageKeys` the sites set and how many
 * `exampleItems` their examples do.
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

  const presets = readPresetEntries(docsDir);

  return {
    ...privacyFacts(),
    ...(components === 0 ? {} : { components: String(components) }),
    ...(palettes === 0 ? {} : { palettes: String(palettes) }),
    ...(examples === 0 ? {} : { examples: String(examples) }),
    ...(presets.length === 0
      ? {}
      : {
          presetFiles: countWord(presets.length),
          presets: countWord(presets.filter((preset) => preset.overlays === undefined).length),
        }),
  };
}
