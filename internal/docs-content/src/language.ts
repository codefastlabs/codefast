/** Which language a page's file is written in, and what that language gives its pages. */

import path from "node:path";

import type { DocsFacts } from "#facts";
import { SOURCE_LANGUAGE } from "#paths";
import type { DocsWords } from "#words";

/**
 * What a site gives the pages of one language.
 */
export interface DocsLanguage {
  /** The `{{name}}` values its pages may name: {@link DocsFacts}. */
  readonly facts?: DocsFacts | undefined;
  /** What docs-content says beside the pages' own words. */
  readonly words: DocsWords;
}

/**
 * The languages a site ships, by language tag, each with what it gives its pages; English is always one of them.
 */
export type DocsLanguages<Given extends DocsLanguage = DocsLanguage> = Readonly<Record<string, Given>> & {
  readonly en: Given;
};

/**
 * Where a site's pages are, and what they may name in each language.
 */
export interface DocsPlaces {
  /** Absolute path of a package's `docs/` folder. */
  readonly docsDir: string;
  /** The languages the site ships; the pages of each beyond English are in `docs/<tag>/`. */
  readonly languages: DocsLanguages;
}

/**
 * Where one page's file sits.
 */
export interface PagePlace {
  /** The `{{name}}` values the page may name. */
  readonly facts: DocsFacts;
  /** The language the page is written in. */
  readonly language: string;
  /** Absolute path of the folder the page's address counts from: `docs/`, or its language's folder in it. */
  readonly root: string;
  /** Absolute path of the English page it translates; an English page has none. */
  readonly source?: string | undefined;
  /** What docs-content says beside the page's own words. */
  readonly words: DocsWords;
}

/**
 * The languages a site ships beyond English, as language tags.
 */
export function translationLanguages(languages: DocsLanguages): Array<string> {
  return Object.keys(languages).filter((language) => language !== SOURCE_LANGUAGE);
}

/**
 * Finds the place of a page's file by its path alone: a page in the folder of a language translates the English page at
 * the same path.
 */
export function pagePlace(file: string, { docsDir, languages }: DocsPlaces): PagePlace {
  const [folder = ""] = path.relative(docsDir, file).split(path.sep);
  const translation = translationLanguages(languages).includes(folder) ? languages[folder] : undefined;

  if (translation === undefined) {
    const { facts = {}, words } = languages.en;

    return { facts, language: SOURCE_LANGUAGE, root: docsDir, words };
  }

  const { facts = {}, words } = translation;
  const root = path.join(docsDir, folder);

  return { facts, language: folder, root, source: path.join(docsDir, path.relative(root, file)), words };
}
