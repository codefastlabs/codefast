/** Waits for React, without which a page is only what the server drew. */

import type { Fault } from "#fault";
import { until } from "#in-page/dom";

const PAGE_LIMIT_MS = 5000;
const DEMO_LIMIT_MS = 2000;

function isTaken(element: Element): boolean {
  return Object.keys(element).some((key) => key.startsWith("__reactFiber$"));
}

/** Whether React has taken over a demo: in place, or in the frame that some demos have to themselves. */
function isAwake(demo: Element): boolean {
  const elements = [
    ...(demo.querySelector("iframe")?.contentDocument?.querySelectorAll("main *") ?? demo.querySelectorAll("*")),
  ];

  return elements.filter((element) => isTaken(element)).length > elements.length / 2;
}

/**
 * Waits until the page answers a click, and tells whether it does. A click before that is lost.
 *
 * @since 0.0.0
 */
export async function pageStarts(): Promise<boolean> {
  return until(() => {
    const main = document.querySelector("main");

    return main !== null && isTaken(main);
  }, PAGE_LIMIT_MS);
}

/**
 * Brings each demo into view and waits until it has started. A demo sleeps until it is seen, and until then it lacks
 * what its component adds, so a rule would report what no visitor meets.
 *
 * @since 0.0.0
 */
export async function demosStart(): Promise<ReadonlyArray<Fault>> {
  const faults: Array<Fault> = [];

  for (const demo of document.querySelectorAll<HTMLElement>("[data-demo]")) {
    demo.scrollIntoView({ block: "center" });

    if (!(await until(() => isAwake(demo), DEMO_LIMIT_MS))) {
      faults.push({ name: `a demo does not start: ${demo.dataset["demo"] ?? ""}` });
    }
  }

  return faults;
}
