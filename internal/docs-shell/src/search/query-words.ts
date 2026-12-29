/** The words of a query: which of them an index is asked for, and whether a page or a title holds them. */

import { SOURCE_LANGUAGE } from "@internal/docs-content/paths";

import type { SiteLanguage } from "#messages/languages";
import { BARE_WORDS, LANGUAGES, TRANSLATION_LANGUAGES } from "#messages/languages";
import { fold } from "#search/search-index";

/** What stands between the letters and digits of a text. */
const SIGNS = /[^\p{L}\p{N}]+/gu;

/** The letters and digits of a word, folded: what one word is compared with another by. */
function bareWord(word: string): string {
  return fold(word).replaceAll(SIGNS, "");
}

/** Whether a word is written without marks in a language other than English. */
function isPlainElsewhere(word: string): boolean {
  return TRANSLATION_LANGUAGES.some((language) => BARE_WORDS[language].plain.test(bareWord(word)));
}

/**
 * The words of a query to ask the index of one language for: all but the signs between them, and of the English index
 * those typed without marks.
 *
 * @remarks
 * Marks say that the query is in another language, which writes some of its words without any: `vi` in `phạm vi`. So
 * beside them a word of such a form is not asked for in English either, whatever it means there.
 *
 * @since 0.0.4
 */
export function askedWords(query: string, written: SiteLanguage): string {
  const words = query.split(/\s+/).filter((word) => bareWord(word) !== "");
  const unmarked = words.filter((word) => fold(word) === word.toLowerCase());

  return written !== SOURCE_LANGUAGE || unmarked.length === words.length
    ? words.join(" ")
    : unmarked.filter((word) => !isPlainElsewhere(word)).join(" ");
}

/**
 * Whether texts that are read together, as a title and its summary, hold every word of a query, each at least inside a
 * longer word. The order of the words and the signs between them do not count, so `alert-dialog` finds "Alert Dialog".
 *
 * @since 0.0.4
 */
export function textsHoldWords(texts: ReadonlyArray<string>, query: string): boolean {
  // Signs alone are looked for as they are, or `@` would find every text.
  const words = bareWord(query) === "" ? [query.trim()] : fold(query).split(SIGNS);
  const folded = texts.map(fold);

  return words.every((word) => folded.some((text) => text.includes(word)));
}

/** What tells whether a page holds a word that it writes in another way. */
interface WordForms {
  /** The words of the query that the page's index has in any form: `disposing` where a page has `disposed`. */
  readonly known: ReadonlySet<string>;
  /** The language of the reader who typed the query. */
  readonly reader: SiteLanguage;
  /** The language the page is written in. */
  readonly written: SiteLanguage;
}

/**
 * Whether a page holds each word of a query, by the words of the page that Pagefind `matched`.
 *
 * @remarks
 * Pagefind finds pages for any word: where no page has it, those with the longest word it starts with, be that one
 * letter. So of each word it is asked whether the page has it, at least inside a longer one, as `contai` in `container`.
 *
 * - An English word may have another ending on the page. Whether two words are forms of one, as `disposing` and `disposed`
 *   are and `theme` and `them` are not, only the index knows.
 * - A word that may be one of the reader's own language, typed without its marks, has to stand alone on an English page:
 *   `pham vi` does not find one with `phase` and `via`.
 *
 * @since 0.0.4
 */
export function holdsWords(
  matched: ReadonlyArray<string>,
  query: string,
  { known, reader, written }: WordForms,
): boolean {
  return query.split(/\s+/).every((typed) => {
    const word = bareWord(typed);

    if (written === SOURCE_LANGUAGE && reader !== SOURCE_LANGUAGE && BARE_WORDS[reader].stripped.test(word)) {
      return matched.some((found) => fold(found).split(SIGNS).includes(word));
    }

    return (
      matched.some((found) => bareWord(found).includes(word)) ||
      (LANGUAGES[written].wordsChangeEndings && known.has(typed))
    );
  });
}
