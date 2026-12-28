/** Looks at a page as two visitors do: one on a laptop by day, and one on a phone at night. */

import path from "node:path";

import type { BrowserContext, Page } from "playwright-core";

import type { Fault } from "#fault";
import type { Answer } from "#newcomers";
import { reportOn } from "#page-report";
import type { Note, PageReport } from "#page-report";
import { inPage, LAPTOP, MISSING_PAGE, PHONE, resize, visit, wake } from "#visitor";
import type { Visitor } from "#visitor";

/** The narrowest phone, and the widths around each change of the layout. */
const WIDTHS = [320, PHONE, 768, 820, 908, 1024, 1100, 1164, 1280, LAPTOP];

const OPEN_OUTLINE = '[data-slot="popover-content"]';

/**
 * Pictures of each page: of all of it, or of the window with the first element that matches a selector.
 *
 * @since 0.0.0
 */
export interface Pictures {
  readonly folder: string;
  readonly of: string;
}

/**
 * A page of a site that answers at `origin`, and what each visitor's browser holds when they come.
 *
 * @since 0.0.0
 */
export interface PageCheck {
  readonly context: BrowserContext;
  readonly origin: string;
  readonly pathname: string;
  readonly pictures?: Pictures | undefined;
  readonly state: Answer["state"];
}

/** Takes the picture of a view as a visitor finds the page: nothing under the pointer, and no control in focus. */
async function takePicture(page: Page, { pathname, pictures }: PageCheck, view: string): Promise<void> {
  if (pictures === undefined) {
    return;
  }

  await page.mouse.move(-1, -1);
  await inPage(page, "dropFocus");

  const name = pathname === "/" ? "home" : pathname.slice(1).replaceAll("/", "_");
  const file = path.join(pictures.folder, `${name}-${view.replaceAll(" ", "-")}.png`);

  if (pictures.of === "page") {
    await page.screenshot({ fullPage: true, path: file });

    return;
  }

  const element = page.locator(pictures.of).first();

  if ((await element.count()) > 0) {
    await element.scrollIntoViewIfNeeded();
    await page.screenshot({ path: file });
  }
}

/** A link of the page to the place `id`, whose address may hold the id encoded. */
function linkTo(id: string): string {
  return `:is(a[href=${JSON.stringify(`#${id}`)}], a[href=${JSON.stringify(`#${encodeURIComponent(id)}`)}])`;
}

/** Follows links, then looks at the page at every width. Gives the heading that the first link leads to. */
async function lookOnLaptop(page: Page, check: PageCheck, note: Note): Promise<string | undefined> {
  const heading = await inPage(page, "farthestTarget");

  if (heading !== undefined) {
    await page.locator(linkTo(heading)).filter({ visible: true }).first().click();
    note(await inPage(page, "missedTarget", "a link to", heading));
  }

  await wake(page, note);
  note([...(await inPage(page, "structureFaults")), ...(await inPage(page, "misplacedMark"))]);

  for (const width of WIDTHS) {
    await resize(page, width);
    note([...(await inPage(page, "sidewaysScroll")), ...(await inPage(page, "wideCards"))], `${String(width)}px`);
  }

  for (const width of [LAPTOP, PHONE]) {
    const view = `${String(width)}px light`;

    await resize(page, width);
    note(await inPage(page, "axeFaults"), view);
    await takePicture(page, check, view);
    note([...(await inPage(page, "boxFaults")), ...(await inPage(page, "focusFaults"))], view);
  }

  note(await inPage(page, "movingChoices"), `${String(PHONE)}px`);

  return heading;
}

/** Follows the last link that the open outline shows, on a phone. */
async function followOutline(page: Page, note: Note): Promise<void> {
  const name = await inPage(page, "outlineName");

  if (name === undefined) {
    return;
  }

  const button = page.getByRole("button", { exact: true, name });

  if ((await button.count()) === 0) {
    note([{ name: `a phone has no button for the outline, "${name}"` }]);

    return;
  }

  await button.click();
  await page.locator(`${OPEN_OUTLINE} a`).first().waitFor();
  note(await inPage(page, "outlinePastWindow", OPEN_OUTLINE), `${String(PHONE)}px`);

  const heading = await inPage(page, "lastTargetIn", OPEN_OUTLINE);

  if (heading !== undefined) {
    await page
      .locator(`${OPEN_OUTLINE} ${linkTo(heading)}`)
      .first()
      .click();
    note(await inPage(page, "missedTarget", "a phone's link to", heading));
  }
}

/** Comes by an address that names a heading, and looks at what is another in the dark. */
async function lookOnPhone(page: Page, check: PageCheck, note: Note, heading: string | undefined): Promise<void> {
  if (heading !== undefined) {
    note(await inPage(page, "missedTarget", "the address with", heading));
  }

  await followOutline(page, note);
  await wake(page, note);

  for (const width of [PHONE, LAPTOP]) {
    const view = `${String(width)}px dark`;

    await resize(page, width);
    note(await inPage(page, "contrastFaults"), view);
    await takePicture(page, check, view);
  }
}

/** An address with a slash at its end leads to the page, whose own address has none. */
async function wrongRedirects({ origin, pathname }: PageCheck): Promise<ReadonlyArray<Fault>> {
  if (pathname === "/" || pathname === MISSING_PAGE) {
    return [];
  }

  const { headers, status } = await fetch(`${origin}${pathname}/?from=mail`, { redirect: "manual" });
  const location = headers.get("location");

  return status === 308 && location === `${pathname}?from=mail`
    ? []
    : [
        {
          detail: `${String(status)} ${location ?? ""}`,
          name: "the address with a slash at its end does not lead to the page",
        },
      ];
}

/**
 * Opens a page twice and reports every fault that a rule can tell.
 *
 * @since 0.0.0
 */
export function checkPage(check: PageCheck): Promise<PageReport> {
  const { context, origin, pathname, state } = check;
  const address = `${origin}${pathname}`;

  return reportOn(pathname, async (note) => {
    const come = async <Result>(
      visitor: Omit<Visitor, "context">,
      look: (page: Page) => Promise<Result>,
    ): Promise<Result> => {
      // What was chosen before, on this page or another, is not there for the next visitor.
      await context.setStorageState(state);

      return visit({ ...visitor, context }, note, look);
    };

    note(await wrongRedirects(check));

    const heading = await come({ address, scheme: "light", width: LAPTOP }, (page) => lookOnLaptop(page, check, note));
    const hash = heading === undefined ? "" : `#${encodeURIComponent(heading)}`;

    await come({ address: `${address}${hash}`, scheme: "dark", width: PHONE }, (page) =>
      lookOnPhone(page, check, note, heading),
    );
  });
}
