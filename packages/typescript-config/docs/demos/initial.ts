/**
 * The first letter of the first word, or nothing for an empty list.
 *
 * @since 0.12.1
 */
export function initial(words: ReadonlyArray<string>): string {
  return words[0]?.charAt(0) ?? "";
}
