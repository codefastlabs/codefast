/** Checks a whole site: every page, several at once, and each page with a fault once more on its own. */

import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";

import { chromium } from "playwright-core";
import type { Browser } from "playwright-core";

import { answerQuestion } from "#newcomers";
import { checkPage } from "#page-check";
import type { PageCheck, Pictures } from "#page-check";
import type { PageReport } from "#page-report";
import { serveSite } from "#site";
import { MISSING_PAGE } from "#visitor";

/** A page mostly waits: to come to rest, for a frame, for its last request. */
const WINDOWS_PER_CORE = 1.5;

/** A second look has the processor to itself, so that a page is not measured before it has caught up. */
const WINDOWS_PER_CORE_AGAIN = 0.5;

/** With more pages than this, the fault is in what they share, and a second look at each only takes time. */
const SECOND_LOOKS = 10;

/** The build is checked as it is, so no page reaches another host. */
const OFFLINE = "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost";

/**
 * What to check: the build in `output`, a site's `.vercel/output`, and of its pages all or some.
 *
 * @since 0.0.0
 */
export interface SiteCheck {
  readonly output: string;
  readonly pages?: ReadonlyArray<string> | undefined;
  readonly pictures?: Pictures | undefined;
}

/**
 * The pages a site lists for search engines, and the one it shows for an address it does not have.
 *
 * @since 0.0.0
 */
export function listPages(output: string): ReadonlyArray<string> {
  const sitemap = readFileSync(path.join(output, "static/sitemap.xml"), "utf8");
  const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address = ""]) => new URL(address).pathname);

  return [...pages, MISSING_PAGE];
}

function windowsFor(perCore: number): number {
  return Math.ceil(availableParallelism() * perCore);
}

/** Checks pages in several windows at once. A window keeps the scripts that the pages share. */
async function checkAll(
  browser: Browser,
  pages: ReadonlyArray<string>,
  atOnce: number,
  check: Omit<PageCheck, "context" | "pathname">,
): Promise<ReadonlyArray<PageReport>> {
  const queue = [...pages];
  const reports: Array<PageReport> = [];

  await Promise.all(
    Array.from({ length: Math.min(atOnce, pages.length) }, async () => {
      const context = await browser.newContext();

      for (let pathname = queue.shift(); pathname !== undefined; pathname = queue.shift()) {
        reports.push(await checkPage({ ...check, context, pathname }));
      }

      await context.close();
    }),
  );

  return reports;
}

/** What both looks at a page found counts. One that broke off says nothing for or against the other. */
function confirm(first: PageReport, second: PageReport): PageReport {
  if (!second.isComplete) {
    return second;
  }

  if (!first.isComplete) {
    return { ...second, seenOnce: first.faults };
  }

  const isIn = ({ faults }: PageReport, name: string): boolean => faults.some((fault) => fault.name === name);

  return {
    ...second,
    faults: second.faults.filter(({ name }) => isIn(first, name)),
    seenOnce: [
      ...first.faults.filter(({ name }) => !isIn(second, name)),
      ...second.faults.filter(({ name }) => !isIn(first, name)),
    ],
  };
}

function isUnsound({ faults }: PageReport): boolean {
  return faults.length > 0;
}

/**
 * Opens the pages of a built site in Chrome and reports on each.
 *
 * @since 0.0.0
 */
export async function checkSite({
  output,
  pages = listPages(output),
  pictures,
}: SiteCheck): Promise<ReadonlyArray<PageReport>> {
  const site = await serveSite(output);
  const browser = await chromium.launch({ args: [OFFLINE], channel: "chrome" });

  try {
    const { origin } = site;
    const { report: home, state } = await answerQuestion(browser, origin);

    // Without their answer the question lies over every page.
    if (!home.isComplete) {
      return [home];
    }

    const reports = await checkAll(browser, pages, windowsFor(WINDOWS_PER_CORE), { origin, pictures, state });
    const unsound = reports.filter(isUnsound);
    const others = [...(isUnsound(home) ? [home] : []), ...reports.filter((report) => !isUnsound(report))];

    if (unsound.length > SECOND_LOOKS) {
      return [...others, ...unsound];
    }

    const seconds = await checkAll(
      browser,
      unsound.map(({ pathname }) => pathname),
      windowsFor(WINDOWS_PER_CORE_AGAIN),
      { origin, state },
    );

    return [
      ...others,
      ...unsound.map((first) => {
        const second = seconds.find(({ pathname }) => pathname === first.pathname);

        return second === undefined ? first : confirm(first, second);
      }),
    ];
  } finally {
    await browser.close();
    await site.close();
  }
}
