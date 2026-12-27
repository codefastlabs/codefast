/** Which language a page's file is written in, and what that language gives its pages. */

import path from "node:path";

import type { DocsFacts } from "#facts";

/**
 * The language every page is written in first, which a page with no translation yet is shown in.
 */
export const SOURCE_LANGUAGE = "en";

/**
 * What a site gives the pages of one language beyond English.
 */
interface DocsLanguage {
  /** The `{{name}}` values its pages may name: {@link DocsFacts}. */
  readonly facts?: DocsFacts | undefined;
}

/**
 * Where a site's pages are, and what they may name in each language.
 */
export interface DocsPlaces {
  /** Absolute path of a package's `docs/` folder. */
  readonly docsDir: string;
  /** The `{{name}}` values an English page may name: {@link DocsFacts}. */
  readonly facts?: DocsFacts | undefined;
  /** The languages the site ships beyond English, by language tag; the pages of each are in `docs/<tag>/`. */
  readonly languages?: Readonly<Record<string, DocsLanguage>> | undefined;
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
}

/**
 * Finds the place of a page's file by its path alone: a page in the folder of a language translates the English page at
 * the same path.
 */
export function pagePlace(file: string, { docsDir, facts = {}, languages = {} }: DocsPlaces): PagePlace {
  const [folder = ""] = path.relative(docsDir, file).split(path.sep);
  const language = Object.hasOwn(languages, folder) ? languages[folder] : undefined;

  if (language === undefined) {
    return { facts, language: SOURCE_LANGUAGE, root: docsDir };
  }

  const root = path.join(docsDir, folder);

  return {
    facts: language.facts ?? {},
    language: folder,
    root,
    source: path.join(docsDir, path.relative(root, file)),
  };
}
