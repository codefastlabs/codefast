/** The first letter of the first word, or nothing for an empty list. */
export function initial(words: ReadonlyArray<string>): string {
  return words[0]?.charAt(0) ?? "";
}
