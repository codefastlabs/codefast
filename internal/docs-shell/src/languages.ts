/** The languages a docs site can be read in. */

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
 * The tag that marks English text on a page in `language`; nothing on an English page, whose text is all English.
 */
export function englishLang(language: SiteLanguage): "en" | undefined {
  return language === "en" ? undefined : "en";
}
