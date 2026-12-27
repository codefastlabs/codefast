/** The words of a query: which of them an index is asked for, and whether a page it finds holds them. */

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
 */
export function askedWords(query: string, written: SiteLanguage): string {
  const words = query.split(/\s+/).filter((word) => bareWord(word) !== "");
  const unmarked = words.filter((word) => fold(word) === word.toLowerCase());

  return written !== SOURCE_LANGUAGE || unmarked.length === words.length
    ? words.join(" ")
    : unmarked.filter((word) => !isPlainElsewhere(word)).join(" ");
}

/**
 * Whether a page written in one language holds each word that a reader of `reader` typed, by the words of the page that
 * Pagefind `matched`.
 *
 * @remarks
 * - Pagefind finds pages for any word: where no page has it, those with the longest word it starts with, be that one
 *   letter. Half of an English word is enough, as its ending may be another on the page: `disposing` finds `disposed`.
 * - A word that may be one of the reader's own language, typed without its marks, has to stand whole on an English page:
 *   `pham vi` does not find one with `phase` and `via`.
 */
export function holdsWords(
  matched: ReadonlyArray<string>,
  query: string,
  { reader, written }: { readonly reader: SiteLanguage; readonly written: SiteLanguage },
): boolean {
  return query.split(/\s+/).every((typed) => {
    const word = bareWord(typed);

    if (written === SOURCE_LANGUAGE && reader !== SOURCE_LANGUAGE && BARE_WORDS[reader].stripped.test(word)) {
      return matched.some((found) => fold(found).split(SIGNS).includes(word));
    }

    const { wordsChangeEndings } = LANGUAGES[written];
    const asked = wordsChangeEndings ? word.slice(0, Math.max(3, Math.floor(word.length / 2))) : word;

    return matched.some((found) => bareWord(found).includes(asked));
  });
}
