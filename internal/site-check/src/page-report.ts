/** Gathers what is wrong with a page. */

import { stripVTControlCharacters } from "node:util";

import type { Fault } from "#fault";

/** Enough of a long message to know the place it speaks of. */
const LOG_LENGTH = 300;

/**
 * What is wrong with a page.
 *
 * @since 0.0.0
 */
export interface PageReport {
  readonly faults: ReadonlyArray<Fault>;
  /** False when the look at the page broke off. The last of `faults` says why. */
  readonly isComplete: boolean;
  readonly pathname: string;
  /** What only one of two looks at the page found. It does not count, but it is told. */
  readonly seenOnce?: ReadonlyArray<Fault> | undefined;
}

/**
 * Notes faults, and the view they were seen in when that says more about them.
 *
 * @since 0.0.0
 */
export type Note = (faults: ReadonlyArray<Fault>, view?: string) => void;

/** Why a look broke off. Playwright tells in further lines what it was waiting for. */
function breakOf(error: unknown): Fault {
  const message = error instanceof Error ? error.message : String(error);
  const [reason = "", ...log] = stripVTControlCharacters(message).split("\n");

  return {
    detail: log
      .map((line) => line.trim())
      .join(" ")
      .slice(0, LOG_LENGTH),
    name: `the page could not be checked: ${reason}`,
  };
}

/**
 * Looks at a page and reports what `look` notes. What was noted before a look breaks off often says why it did.
 *
 * @since 0.0.0
 */
export async function reportOn(pathname: string, look: (note: Note) => Promise<void>): Promise<PageReport> {
  const faults: Array<Fault> = [];

  try {
    await look((found, view) => {
      faults.push(
        ...found.map(({ detail, name }) => ({
          detail: [view, detail].filter((part) => part !== undefined).join(": "),
          name,
        })),
      );
    });

    return { faults, isComplete: true, pathname };
  } catch (error) {
    return { faults: [...faults, breakOf(error)], isComplete: false, pathname };
  }
}
