/** Answers the question that a site asks everyone once, whether their visits may be counted. */

import type { Browser } from "playwright-core";

import { reportOn } from "#page-report";
import type { PageReport } from "#page-report";
import { inPage, LAPTOP, PHONE, resize, visit, wake } from "#visitor";

const QUESTION = '[data-slot="consent-banner"]';
const DECLINE = `${QUESTION} [data-action="reject"]`;

/** A country whose law wants a yes before a visit is counted, and one that lets a site count until it hears a no. */
const NEWCOMERS = [
  { country: "DE", scheme: "light" },
  { country: "US", scheme: "dark" },
] as const;

type BrowserState = Awaited<ReturnType<Awaited<ReturnType<Browser["newContext"]>>["storageState"]>>;

/**
 * What newcomers found, and what the browser keeps of their answer.
 *
 * @since 0.0.0
 */
export interface Answer {
  readonly report: PageReport;
  readonly state: BrowserState;
}

/**
 * Opens the home page as newcomers do, checks the question and declines. It lies over a corner of the page until it is
 * answered, and nothing can be measured under it, so every other page is opened with the answer given.
 *
 * @since 0.0.0
 */
export async function answerQuestion(browser: Browser, origin: string): Promise<Answer> {
  let state: BrowserState = { cookies: [], origins: [] };

  const report = await reportOn("/", async (note) => {
    const states = await Promise.all(
      NEWCOMERS.map(async ({ country, scheme }) => {
        const context = await browser.newContext({ extraHTTPHeaders: { "x-vercel-ip-country": country } });

        await visit({ address: origin, context, scheme, width: LAPTOP }, note, async (page) => {
          await page.locator(QUESTION).waitFor();
          await wake(page, note);

          for (const width of [LAPTOP, PHONE]) {
            await resize(page, width);
            note(await inPage(page, "axeFaults", QUESTION), `${String(width)}px ${scheme}, a newcomer from ${country}`);
          }

          await page.locator(DECLINE).click();
          await page.locator(QUESTION).waitFor({ state: "detached" });
        });

        return context.storageState();
      }),
    );

    [state = state] = states;
  });

  return { report, state };
}
