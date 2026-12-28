/** What is too wide for the window, or moves when it is pressed. */

import type { Fault } from "#fault";
import { drawn, nameOf, SAMPLE, until, wordsOf } from "#in-page/dom";

/** How long what follows the window, such as a chart, may take to fit a new width. */
const FOLLOW_MS = 500;

/**
 * Whether the page scrolls sideways, and the elements whose edge makes it so.
 *
 * @since 0.0.0
 */
export async function sidewaysScroll(): Promise<ReadonlyArray<Fault>> {
  const root = document.documentElement;

  if (await until(() => root.scrollWidth <= root.clientWidth, FOLLOW_MS)) {
    return [];
  }

  const widest = [...document.body.querySelectorAll("*")].filter(
    (element) => Math.abs(element.getBoundingClientRect().right + scrollX - root.scrollWidth) <= 1,
  );

  return [
    {
      detail: `${String(root.scrollWidth)}px wide`,
      name: `the page scrolls sideways, by ${widest.slice(-2).map(nameOf).join(" and ")}`,
    },
  ];
}

/**
 * The tables whose rows are cards on a phone, and wider than it.
 *
 * @since 0.0.0
 */
export function wideCards(): ReadonlyArray<Fault> {
  return [...document.querySelectorAll("table")]
    .filter(({ parentElement, tHead }) => {
      const isStacked = tHead !== null && getComputedStyle(tHead).display === "none";

      return isStacked && parentElement !== null && parentElement.scrollWidth > parentElement.clientWidth;
    })
    .filter((table) => table.closest(SAMPLE) === null)
    .map((table) => ({ name: `a table's cards are wider than the screen: ${wordsOf(table.caption ?? table)}` }));
}

function isMade(choice: Element): boolean {
  return (
    (choice instanceof HTMLInputElement && choice.checked) ||
    choice.getAttribute("aria-checked") === "true" ||
    choice.getAttribute("aria-selected") === "true"
  );
}

/**
 * Presses the last choice of each tab list and radio group that is not made yet, and names each that moves away from
 * under the pointer.
 *
 * @since 0.0.0
 */
export async function movingChoices(): Promise<ReadonlyArray<Fault>> {
  const anyChoice = "[role=tab], [role=radio], input[type=radio]";
  const groups = new Set(
    [...document.querySelectorAll(`main :is(${anyChoice})`)].map(
      (element) => element.closest("[role=tablist], [role=radiogroup], fieldset") ?? element.parentElement,
    ),
  );
  const faults: Array<Fault> = [];

  for (const group of groups) {
    const choice = [...(group?.querySelectorAll<HTMLElement>(anyChoice) ?? [])]
      .filter((element) => !element.matches(":disabled") && !isMade(element))
      .at(-1);
    const seen = choice?.closest("label") ?? choice;

    if (choice === undefined || seen === undefined || !seen.checkVisibility()) {
      continue;
    }

    seen.scrollIntoView({ block: "center" });
    await drawn();

    const before = seen.getBoundingClientRect().top;

    choice.focus({ preventScroll: true });
    choice.click();
    await drawn();

    const by = seen.isConnected ? seen.getBoundingClientRect().top - before : 0;

    if (Math.abs(by) > 1) {
      faults.push({
        detail: `by ${String(Math.round(by))}px`,
        name: `a choice moves as it is pressed: ${wordsOf(seen)}`,
      });
    }
  }

  return faults;
}
