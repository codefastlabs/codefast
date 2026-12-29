import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import type { ApiOutline } from "@internal/docs-api/outline";
import { readOutline } from "@internal/docs-api/outline";
import { readPresetReference } from "@internal/docs-capture/reference-files";
import { SOURCE_LANGUAGE } from "@internal/docs-content/paths";

import {
  categoryId,
  COMPONENTS_FOLDER,
  COMPONENTS_PATH,
  componentCategories,
  componentCount,
  componentDemo,
} from "#data/component-catalog";
import type { SiteLanguage, TranslationLanguage } from "#messages/languages";
import { TRANSLATION_LANGUAGES } from "#messages/languages";
import { commandPaths } from "#node/commands";
import { MESSAGES } from "#node/messages";
import { presetPaths } from "#node/presets";
import { CONSENT_MAX_AGE_DAYS } from "#privacy/preferences";
import { EXAMPLE_ITEMS, STORED_ITEMS } from "#privacy/privacy-facts";
import type { SiteId } from "#site/site-origin";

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
 * The languages a site ships beyond English: those the shell speaks that have a folder of pages in its `docs/`.
 *
 * @since 0.0.4
 */
export function siteLanguages(docsDir: string): Array<TranslationLanguage> {
  return TRANSLATION_LANGUAGES.filter((language) => existsSync(path.join(docsDir, language)));
}

/** The URL paths of a site's API overview and pages, in outline order; empty without an outline. */
function apiPaths(docsDir: string): Array<string> {
  const { apiOutline } = siteSources(docsDir);

  if (apiOutline === undefined) {
    return [];
  }

  const slugs = readOutline(apiOutline).categories.flatMap((category) => category.pages.map((page) => page.slug));

  return ["/api", ...slugs.map((slug) => `/api/${slug}`)];
}

/**
 * The component categories a gallery lists, for a package that writes a page per component under
 * `docs/en/components/`; `undefined` for any other.
 */
function galleryCategories(docsDir: string): ApiOutline["categories"] | undefined {
  const { apiOutline } = siteSources(docsDir);

  return apiOutline === undefined || !existsSync(path.join(docsDir, SOURCE_LANGUAGE, COMPONENTS_FOLDER))
    ? undefined
    : componentCategories(readOutline(apiOutline).categories);
}

/**
 * The URL paths of a component gallery: every component, then each component category, in outline order; empty for a
 * package without one.
 *
 * @since 0.0.1
 */
export function galleryPaths(docsDir: string): Array<string> {
  const categories = galleryCategories(docsDir);

  return categories === undefined
    ? []
    : [COMPONENTS_PATH, ...categories.map((category) => `${COMPONENTS_PATH}/${categoryId(category.title)}`)];
}

/**
 * The URL paths of every page a site builds from data beside its authored ones: the API reference, the commands, the
 * presets, and the gallery's lists on a site that has one.
 *
 * @remarks
 * The one list of them. A page may link to these paths, and the build renders them and names them in the sitemap.
 *
 * @since 0.0.1
 */
export function generatedPaths(docsDir: string): Array<string> {
  return [...apiPaths(docsDir), ...commandPaths(docsDir), ...presetPaths(docsDir), ...galleryPaths(docsDir)];
}

/**
 * What keeps a component gallery's pages in step with its API outline: each component has its page at
 * `docs/en/components/<category id>/<slug>.mdx` and its demo at `docs/demos/<slug>-demo.tsx`, and each category folder
 * holds only its own components' pages. Empty when they are in step, or for a package without a gallery.
 *
 * @since 0.0.1
 */
export function componentPageProblems(docsDir: string): Array<string> {
  const categories = galleryCategories(docsDir);

  if (categories === undefined) {
    return [];
  }

  const folder = path.join(SOURCE_LANGUAGE, COMPONENTS_FOLDER);
  const problems: Array<string> = [];
  const expected = new Set<string>();

  for (const category of categories) {
    for (const page of category.pages) {
      const file = path.join(folder, categoryId(category.title), `${page.slug}.mdx`);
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

  const found = readdirSync(path.join(docsDir, folder), { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => path.join(folder, file));

  for (const file of found) {
    if (!expected.has(file)) {
      problems.push(`docs/${file} is no component of its category in ${API_OUTLINE_FILE}`);
    }
  }

  return problems;
}

/**
 * What the sites keep in a visitor's browser and for how long, the same on every site, as the privacy page states it.
 */
function privacyFacts(language: SiteLanguage): Record<string, string> {
  const { countWord, storedItems } = MESSAGES[language];
  const cookies = STORED_ITEMS.filter((item) => item.where === "cookie").length;

  return {
    consentDays: String(CONSENT_MAX_AGE_DAYS),
    cookies: countWord(cookies),
    exampleItems: countWord(EXAMPLE_ITEMS.length),
    optInRegions: storedItems.optInRegions,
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
 * @param docsDir - Absolute path of the site's `docs/` folder.
 * @param language - The language of the pages that name the facts, for their words; English by default.
 *
 * @since 0.0.1
 */
export function siteFacts(docsDir: string, language: SiteLanguage = "en"): Record<string, string> {
  const { apiOutline, examplesDir, packageDir } = siteSources(docsDir);
  const { countWord } = MESSAGES[language];
  const themesDir = path.join(packageDir, "src", "css", "themes");
  const components = apiOutline === undefined ? 0 : componentCount(readOutline(apiOutline).categories);
  const palettes = existsSync(themesDir) ? readdirSync(themesDir).filter((file) => file.endsWith(".css")).length : 0;
  const examples =
    examplesDir === undefined
      ? 0
      : readdirSync(examplesDir, { withFileTypes: true }).filter(
          (entry) => entry.isDirectory() && /^\d+-/.test(entry.name),
        ).length;

  const presets = readPresetReference(docsDir)?.data.presets ?? [];

  return {
    ...privacyFacts(language),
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
