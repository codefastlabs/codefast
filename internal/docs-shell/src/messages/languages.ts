/** The languages a docs site can be read in. */

import type { SiteId } from "#site/site-origin";

/** What the shell knows of a language beside its words. */
interface LanguageFacts {
  /** The name its own readers know it by. */
  readonly name: string;
  /** Whether a word has other endings, so that one form of it answers a search for another. */
  readonly wordsChangeEndings: boolean;
}

const LANGUAGE_FACTS = {
  en: { name: "English", wordsChangeEndings: true },
  vi: { name: "Tiếng Việt", wordsChangeEndings: false },
} as const;

/**
 * A language a page can be read in, by its language tag.
 */
export type SiteLanguage = keyof typeof LANGUAGE_FACTS;

/**
 * Each language the shell speaks, by language tag. A site ships one beyond English when its package's `docs/` has a
 * folder of that name.
 *
 * @remarks
 * A language is an entry here and the file of its words in `messages/`, which `router-options` loads for a page and
 * `node/messages` for the build; the type check names what is missing.
 */
export const LANGUAGES: Readonly<Record<SiteLanguage, LanguageFacts>> = LANGUAGE_FACTS;

/**
 * A language beyond English, by its language tag.
 */
export type TranslationLanguage = Exclude<SiteLanguage, "en">;

/**
 * The languages the shell speaks beyond English, by language tag.
 */
export const TRANSLATION_LANGUAGES: ReadonlyArray<TranslationLanguage> = (
  Object.keys(LANGUAGES) as Array<SiteLanguage>
).filter((language) => language !== "en");

/**
 * The languages each docs site ships beyond English, by the site's id; a site in English alone may be left out.
 */
export type ShippedLanguages = Readonly<Partial<Record<SiteId, ReadonlyArray<TranslationLanguage>>>>;

/**
 * The tag that marks English text on a page in `language`; nothing on an English page, whose text is all English.
 */
export function englishLang(language: SiteLanguage): "en" | undefined {
  return language === "en" ? undefined : "en";
}
