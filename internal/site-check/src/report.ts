/** Writes what a check found for whoever has to fix it. */

import type { PageReport } from "#page-report";

/** How many pages, or elements, a fault names before it only counts them. */
const NAMED = 5;

function firstOf(names: ReadonlySet<string>): ReadonlyArray<string> {
  const more = names.size - NAMED;

  return [...[...names].slice(0, NAMED), ...(more > 0 ? [`and ${String(more)} more`] : [])];
}

/**
 * Tells each fault once, with what was measured and the pages that have it, then how to look at one of them again.
 *
 * @since 0.0.0
 */
export function describe(reports: ReadonlyArray<PageReport>, packageName: string): string {
  const found = Map.groupBy(
    reports.flatMap(({ faults, pathname }) => faults.map((fault) => ({ ...fault, pathname }))),
    ({ name }) => name,
  );
  const pages = new Set(reports.map(({ pathname }) => pathname));
  const unsound = new Set(reports.filter(({ faults }) => faults.length > 0).map(({ pathname }) => pathname));
  const [example] = unsound;
  const counted = `${String(pages.size)} page${pages.size === 1 ? "" : "s"}`;

  return [
    ...[...found].map(([name, faults]) => {
      const details = new Set(faults.map(({ detail = "" }) => detail).filter((detail) => detail !== ""));
      const having = new Set(faults.map(({ pathname }) => pathname));

      return [name, ...firstOf(details), `on ${firstOf(having).join(", ")}`].join("\n    ");
    }),
    example === undefined
      ? `site-check: no fault on ${counted} of ${packageName}`
      : `site-check: a fault on ${String(unsound.size)} of ${counted} of ${packageName}. To check one again, with pictures:\n` +
        `    pnpm site-check --filter=${packageName} -- ${example} --shoot page`,
  ].join("\n\n");
}
