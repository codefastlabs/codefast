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
