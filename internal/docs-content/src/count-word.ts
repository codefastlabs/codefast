const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"] as const;

/**
 * A count as prose writes it: a word up to ten (`four`), digits above (`67`).
 *
 * @since 0.0.1
 */
export function countWord(count: number): string {
  return NUMBER_WORDS[count] ?? String(count);
}
