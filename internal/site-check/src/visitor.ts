/** Opens a page in Chrome as a visitor does, and calls the rules in it. */

import type { BrowserContext, Page } from "playwright-core";

import type * as InPage from "#in-page/index";
import type { Note } from "#page-report";

/**
 * An address that no site has, which shows the page for that.
 *
 * @since 0.0.0
 */
export const MISSING_PAGE = "/no-such-page";

/**
 * The widths of the window whose pages are looked at most closely.
 *
 * @since 0.0.0
 */
export const LAPTOP = 1440;

/**
 * The width of a phone.
 *
 * @since 0.0.0
 */
export const PHONE = 390;

const HEIGHT = 900;
const TIMEOUT_MS = 20_000;

/** How long to wait for a page that keeps asking for something, such as a video, before it is measured as it stands. */
const QUIET_MS = 3000;

/** Longer than a rule takes on a busy computer. */
const ANSWER_LIMIT_MS = 60_000;

/**
 * How a visitor comes to a page.
 *
 * @since 0.0.0
 */
export interface Visitor {
  readonly address: string;
  readonly context: BrowserContext;
  readonly scheme: "dark" | "light";
  readonly width: number;
}

type Rules = typeof InPage;

/** The rules as the page finds them, once {@link inPage} has matched the arguments to the name. */
type LoadedRules = Readonly<Record<keyof Rules, (...given: ReadonlyArray<unknown>) => unknown>>;

/** Which rule to call, and with what. It reaches the page as data, never as code. */
interface RuleCall {
  readonly given: ReadonlyArray<unknown>;
  readonly name: keyof Rules;
}

/**
 * Gives up on a page that never answers, such as one that Chrome has stopped drawing. Playwright would wait for good.
 *
 * @since 0.0.0
 */
export async function answerTo<Answer>(question: string, answer: Promise<Answer>): Promise<Answer> {
  const { promise, reject } = Promise.withResolvers<never>();
  const timer = setTimeout(() => {
    reject(new Error(`no answer to ${question} in ${String(ANSWER_LIMIT_MS / 1000)} seconds`));
  }, ANSWER_LIMIT_MS);

  try {
    return await Promise.race([answer, promise]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Calls a function of `src/in-page` in the page.
 *
 * @since 0.0.0
 */
export async function inPage<Name extends keyof Rules>(
  page: Page,
  name: Name,
  ...args: Parameters<Rules[Name]>
): Promise<Awaited<ReturnType<Rules[Name]>>> {
  const call: RuleCall = { given: args, name };
  const ask = async (): Promise<unknown> => {
    // Text, because Vitest rewrites an import inside a function.
    const rules = await page.evaluateHandle<LoadedRules>('import("/@site-check/index")');

    return rules.evaluate((loaded, { given, name: rule }) => loaded[rule](...given), call);
  };

  return (await answerTo(name, ask())) as Awaited<ReturnType<Rules[Name]>>;
}

/** Notes what goes wrong while the page loads and runs. */
function listen(page: Page, note: Note): void {
  const firstLine = (text: string): string => text.split("\n", 1)[0]?.slice(0, 200) ?? "";

  page.on("pageerror", ({ message }) => {
    note([{ name: `the page throws: ${firstLine(message)}` }]);
  });
  page.on("console", (message) => {
    // A request that fails is noted by its address.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      note([{ name: `the page logs an error: ${firstLine(message.text())}` }]);
    }
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && !response.request().isNavigationRequest()) {
      note([{ name: `a request fails: ${String(response.status())} for ${new URL(response.url()).pathname}` }]);
    }
  });
}

/**
 * Opens a page, looks at it once React has it, and closes it.
 *
 * @since 0.0.0
 */
export async function visit<Result>(
  { address, context, scheme, width }: Visitor,
  note: Note,
  look: (page: Page) => Promise<Result>,
): Promise<Result> {
  const page = await context.newPage();

  try {
    page.setDefaultTimeout(TIMEOUT_MS);
    listen(page, note);
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.setViewportSize({ height: HEIGHT, width });

    const response = await page.goto(address, { waitUntil: "load" });
    const expected = new URL(address).pathname === MISSING_PAGE ? 404 : 200;

    if (response?.status() !== expected) {
      note([{ name: `the page answers ${String(response?.status())}, not ${String(expected)}` }]);
    }

    if (!(await inPage(page, "pageStarts"))) {
      throw new Error("React has not taken it over");
    }

    return await look(page);
  } finally {
    await page.close();
  }
}

/**
 * Starts every demo and waits until the page asks for nothing more, so that it can be measured.
 *
 * @since 0.0.0
 */
export async function wake(page: Page, note: Note): Promise<void> {
  note(await inPage(page, "demosStart"));
  await page.waitForLoadState("networkidle", { timeout: QUIET_MS }).catch(() => undefined);
  // A demo in a frame is measured from inside the frame.
  await answerTo("axe", Promise.all(page.frames().map((frame) => frame.evaluate('import("/@site-check/axe-core")'))));
}

/**
 * Gives the window another width, at the top of the page.
 *
 * @since 0.0.0
 */
export async function resize(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ height: HEIGHT, width });
  await inPage(page, "toTop");
}
