/** The counts up to ten in words, from zero, by language. */
const NUMBER_WORDS: Readonly<Record<string, ReadonlyArray<string>>> = {
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
  vi: ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"],
};

/**
 * A count as prose writes it: a word up to ten (`four`), digits above (`67`) and in a language whose words are not known.
 *
 * @param count - A whole number.
 * @param language - The language of the prose, as a language tag.
 *
 * @since 0.0.1
 */
export function countWord(count: number, language = "en"): string {
  return NUMBER_WORDS[language]?.[count] ?? String(count);
}
