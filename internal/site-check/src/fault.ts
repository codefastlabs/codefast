/** What a rule reports. */

/**
 * Something wrong with a page.
 *
 * @since 0.0.0
 */
export interface Fault {
  /** Which of the elements that `name` stands for, or what was measured. */
  readonly detail?: string | undefined;
  /** What is wrong, in the same words wherever it has the same cause, so that a report tells it once. */
  readonly name: string;
}
