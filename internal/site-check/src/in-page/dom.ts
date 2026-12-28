/** What the rules share: what on a page is not the page's own, how a report names an element, and how to wait. */

/**
 * A demo, or a strip of values. What stands in it is a sample, such as the links of a menu that lead nowhere.
 *
 * @since 0.0.0
 */
export const SAMPLE = "[data-demo], [data-specimen]";

/** Short enough to lose no time, and long enough to leave the page the processor. */
const POLL_MS = 40;

/**
 * What an element is called, or says, on one line and cut to what tells it from the next.
 *
 * @since 0.0.0
 */
export function wordsOf(element: Element): string {
  const words = element.getAttribute("aria-label") ?? element.textContent;

  return `"${words.trim().replaceAll(/\s+/g, " ").slice(0, 40)}"`;
}

/**
 * An element by its tag, its first classes and its words.
 *
 * @since 0.0.0
 */
export function nameOf(element: Element): string {
  return `${[element.tagName.toLowerCase(), ...element.classList].slice(0, 3).join(".")} ${wordsOf(element)}`;
}

/**
 * Whether `condition` comes true within `limit` milliseconds.
 *
 * @since 0.0.0
 */
export async function until(condition: () => boolean, limit: number): Promise<boolean> {
  const end = performance.now() + limit;

  while (!condition()) {
    if (performance.now() > end) {
      return false;
    }

    await new Promise((resolve) => {
      setTimeout(resolve, POLL_MS);
    });
  }

  return true;
}

/**
 * Waits until the page is drawn, and once more for what follows its new size or place by a frame.
 *
 * @since 0.0.0
 */
export async function drawn(): Promise<void> {
  for (let frame = 0; frame < 2; frame += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
}

/**
 * Goes to the top of the page. Further down, the header lies over what the page has scrolled under it.
 *
 * @since 0.0.0
 */
export async function toTop(): Promise<void> {
  scrollTo({ behavior: "instant", left: 0, top: 0 });
  await drawn();
}

/**
 * Takes the focus from whatever control has it.
 *
 * @since 0.0.0
 */
export function dropFocus(): void {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}
