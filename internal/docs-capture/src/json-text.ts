/**
 * A value as the text of a JSON file a generator writes: indented, with a line end after it.
 *
 * @since 0.0.2
 */
export function jsonText(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
