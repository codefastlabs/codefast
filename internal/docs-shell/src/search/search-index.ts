/** What a site's build writes of its search and ⌘K reads back, which have to agree to the letter. */

import { SOURCE_LANGUAGE } from "@internal/docs-content/paths";

/**
 * The URL path every site serves its index of a language from, for its own pages and for those of the other sites.
 *
 * @since 0.0.4
 */
export function searchIndexPath(language: string): string {
  return language === SOURCE_LANGUAGE ? "/pagefind/" : `/pagefind/${language}/`;
}

/**
 * The key an English page's title in another language has in the index, where the page is translated.
 *
 * @since 0.0.4
 */
export function translatedTitleKey(language: string): string {
  return `title_${language}`;
}

/**
 * A text as search compares it: in lower case and without the marks of its letters. A `đ` becomes a `d` by name, since
 * it is a letter of its own and has no mark to take off.
 *
 * @since 0.0.4
 */
export function fold(text: string): string {
  return text.toLowerCase().normalize("NFD").replaceAll(/\p{M}/gu, "").replaceAll("đ", "d");
}
