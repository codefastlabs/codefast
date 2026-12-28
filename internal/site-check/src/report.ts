/** Writes what a check found for whoever has to fix it. */

import type { Fault } from "#fault";
import type { PageReport } from "#page-report";

/** How many pages, or elements, a fault names before it only counts them. */
const NAMED = 5;

function firstOf(names: ReadonlySet<string>): ReadonlyArray<string> {
  const more = names.size - NAMED;

  return [...[...names].slice(0, NAMED), ...(more > 0 ? [`and ${String(more)} more`] : [])];
}

/** Each fault once, with what was measured and the pages that have it. */
function tell(
  reports: ReadonlyArray<PageReport>,
  faultsOf: (report: PageReport) => ReadonlyArray<Fault>,
): ReadonlyArray<string> {
  const found = Map.groupBy(
    reports.flatMap((report) => faultsOf(report).map((fault) => ({ ...fault, pathname: report.pathname }))),
    ({ name }) => name,
  );

  return [...found].map(([name, faults]) => {
    const details = new Set(faults.map(({ detail = "" }) => detail).filter((detail) => detail !== ""));
    const pages = new Set(faults.map(({ pathname }) => pathname));

    return [name, ...firstOf(details), `on ${firstOf(pages).join(", ")}`].join("\n    ");
  });
}

function count(pages: number): string {
  return `${String(pages)} page${pages === 1 ? "" : "s"}`;
}

/**
 * Tells each fault once, then how to look at a page that has one again.
 *
 * @since 0.0.0
 */
export function describe(reports: ReadonlyArray<PageReport>, packageName: string): string {
  const pages = new Set(reports.map(({ pathname }) => pathname));
  const unsound = new Set(reports.filter(({ faults }) => faults.length > 0).map(({ pathname }) => pathname));
  const seenOnce = tell(reports, (report) => report.seenOnce ?? []);
  const [example] = unsound;

  return [
    ...(seenOnce.length > 0 ? ["site-check: seen once and not at a second look, so not counted:", ...seenOnce] : []),
    ...(seenOnce.length > 0 && example !== undefined ? ["site-check: seen twice:"] : []),
    ...tell(reports, ({ faults }) => faults),
    example === undefined
      ? `site-check: no fault on ${count(pages.size)} of ${packageName}`
      : `site-check: a fault on ${String(unsound.size)} of ${count(pages.size)} of ${packageName}. To check one again, with pictures:\n` +
        `    pnpm --filter ${packageName} site-check ${example} --shoot page`,
  ].join("\n\n");
}
