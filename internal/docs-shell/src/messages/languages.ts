/** The languages a docs site can be read in. */

import type { SiteId } from "#site/site-origin";

/**
 * The languages the shell speaks beyond English, by language tag. A site ships one when its package's `docs/` has a
 * folder of that name.
 */
export const TRANSLATION_LANGUAGES = ["vi"] as const;

/**
 * A language beyond English, by its language tag.
 */
export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];

/**
 * A language a page can be read in, by its language tag.
 */
export type SiteLanguage = TranslationLanguage | "en";

/**
 * The languages each docs site ships beyond English, by the site's id; a site in English alone may be left out.
 */
export type ShippedLanguages = Readonly<Partial<Record<SiteId, ReadonlyArray<TranslationLanguage>>>>;

/**
 * Each language by the name its own readers know it by.
 */
export const LANGUAGE_NAMES: Readonly<Record<SiteLanguage, string>> = { en: "English", vi: "Tiếng Việt" };

/**
 * The tag that marks English text on a page in `language`; nothing on an English page, whose text is all English.
 */
export function englishLang(language: SiteLanguage): "en" | undefined {
  return language === "en" ? undefined : "en";
}
