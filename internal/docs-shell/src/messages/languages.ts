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
 *
 * @since 0.0.4
 */
export type SiteLanguage = keyof typeof LANGUAGE_FACTS;

/**
 * Each language the shell speaks, by language tag. A site ships one beyond English when its package's `docs/` has a
 * folder of that name.
 *
 * @remarks
 * A language is an entry here and the file of its words in `messages/`, which `router-options` loads for a page and
 * `node/messages` for the build; the type check names what is missing. The `turbo.jsonc` of every site names the folder
 * of its pages, and a test fails for each site that does not.
 *
 * @since 0.0.4
 */
export const LANGUAGES: Readonly<Record<SiteLanguage, LanguageFacts>> = LANGUAGE_FACTS;

/**
 * A language beyond English, by its language tag.
 *
 * @since 0.0.4
 */
export type TranslationLanguage = Exclude<SiteLanguage, "en">;

/**
 * The languages the shell speaks beyond English, by language tag.
 *
 * @since 0.0.4
 */
export const TRANSLATION_LANGUAGES: ReadonlyArray<TranslationLanguage> = (
  Object.keys(LANGUAGES) as Array<SiteLanguage>
).filter((language) => language !== "en");

/** How the words of a language look where they bear no marks, by which search tells them from English ones. */
interface BareWords {
  /** A word it writes without marks. */
  readonly plain: RegExp;
  /** Any of its words, typed without the marks. */
  readonly stripped: RegExp;
}

/** What a Vietnamese syllable starts with, if not with its vowel. */
const VIETNAMESE_START = "(?:[bcdghklmnprstvx]|[cgknpt]h|gi|ngh?|qu|tr)?";

/**
 * How the words of each language beyond English look without marks.
 *
 * @remarks
 * A Vietnamese word is one syllable: a start, one to three vowels and at most one ending. Some vowels side by side, and
 * the endings `c`, `ch`, `p` and `t`, always come with a mark, so a plain word has none of them.
 *
 * @since 0.0.4
 */
export const BARE_WORDS: Readonly<Record<TranslationLanguage, BareWords>> = {
  vi: {
    plain: new RegExp(
      `^${VIETNAMESE_START}(?:(?:[aeiouy]|o[ae]|uy)(?:m|n[gh]?)?|a[iouy]|eo|i[au]|oi|oa[ioy]|oeo|u[ai]|uy[au])$`,
    ),
    stripped: new RegExp(`^${VIETNAMESE_START}[aeiouy]{1,3}(?:ch?|m|n[gh]?|p|t)?$`),
  },
};

/**
 * The languages each docs site ships beyond English, by the site's id; a site in English alone may be left out.
 *
 * @since 0.0.4
 */
export type ShippedLanguages = Readonly<Partial<Record<SiteId, ReadonlyArray<TranslationLanguage>>>>;

/**
 * Whether a site has pages in a language, as every site has in English.
 *
 * @since 0.0.4
 */
export function shipsLanguage(shipped: ShippedLanguages, id: SiteId, language: SiteLanguage): boolean {
  return language === "en" || shipped[id]?.includes(language) === true;
}

/**
 * The tag that marks English text on a page in `language`; nothing on an English page, whose text is all English.
 *
 * @since 0.0.4
 */
export function englishLang(language: SiteLanguage): "en" | undefined {
  return language === "en" ? undefined : "en";
}
