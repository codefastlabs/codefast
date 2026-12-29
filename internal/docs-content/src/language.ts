/** Which language a page's file is written in, and what that language gives its pages. */

import path from "node:path";

import type { DocsFacts } from "#facts";
import { SOURCE_LANGUAGE } from "#paths";
import type { DocsWords } from "#words";

/**
 * What a site gives the pages of one language.
 *
 * @since 0.0.4
 */
export interface DocsLanguage {
  /** The `{{name}}` values its pages may name: {@link DocsFacts}. */
  readonly facts?: DocsFacts | undefined;
  /** What docs-content says beside the pages' own words. */
  readonly words: DocsWords;
}

/**
 * The languages a site ships, by language tag, each with what it gives its pages; English is always one of them.
 *
 * @since 0.0.4
 */
export type DocsLanguages<Given extends DocsLanguage = DocsLanguage> = Readonly<Record<string, Given>> & {
  readonly en: Given;
};

/**
 * Where a site's pages are, and what they may name in each language.
 *
 * @since 0.0.4
 */
export interface DocsPlaces {
  /** Absolute path of a package's `docs/` folder, which holds the pages of each language in `docs/<tag>/`. */
  readonly docsDir: string;
  /** The languages the site ships. */
  readonly languages: DocsLanguages;
}

/**
 * Where one page's file sits.
 *
 * @since 0.0.4
 */
export interface PagePlace {
  /** The `{{name}}` values the page may name. */
  readonly facts: DocsFacts;
  /** The language the page is written in. */
  readonly language: string;
  /** Absolute path of its language's folder, which the page's address counts from. */
  readonly root: string;
  /** Absolute path of the English page it translates; an English page has none. */
  readonly source?: string | undefined;
  /** What docs-content says beside the page's own words. */
  readonly words: DocsWords;
}

/**
 * The languages a site ships beyond English, as language tags.
 *
 * @since 0.0.4
 */
export function translationLanguages(languages: DocsLanguages): Array<string> {
  return Object.keys(languages).filter((language) => language !== SOURCE_LANGUAGE);
}

/**
 * Finds the place of a page's file by its path alone: the first folder in `docs/` is its language, and a page beyond
 * English translates the English one at the same path.
 *
 * @throws When the site ships no language by the name of that folder.
 *
 * @since 0.0.4
 */
export function pagePlace(file: string, { docsDir, languages }: DocsPlaces): PagePlace {
  const [language = ""] = path.relative(docsDir, file).split(path.sep);
  const given = Object.hasOwn(languages, language) ? languages[language] : undefined;

  if (given === undefined) {
    throw new Error(
      `${path.relative(docsDir, file)}: a page is in the folder of its language, one of ${Object.keys(languages).join(", ")}`,
    );
  }

  const { facts = {}, words } = given;
  const root = path.join(docsDir, language);
  const source =
    language === SOURCE_LANGUAGE ? undefined : path.join(docsDir, SOURCE_LANGUAGE, path.relative(root, file));

  return { facts, language, root, source, words };
}
