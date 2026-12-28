/** Where a link to a place in the page leaves the visitor. */

import type { Fault } from "#fault";
import { SAMPLE, until } from "#in-page/dom";
import { targetOf } from "#in-page/structure";

/** How long a page has to lie still before it counts as at rest: a font or a picture may still move it. */
const REST_MS = 350;
const REST_LIMIT_MS = 3000;

/** The room a heading may have under the header. */
const ROOM = 40;

function isInWindow(element: Element): boolean {
  const { bottom, top, width } = element.getBoundingClientRect();

  return element.checkVisibility() && width > 0 && top >= 0 && bottom <= innerHeight;
}

/** The place in the page that a link leads to, unless it is the page itself, as of "Back to top". */
function placeOf(link: HTMLAnchorElement): Element | undefined {
  const place = document.getElementById(targetOf(link));

  return place === null || place.matches("main") ? undefined : place;
}

/**
 * Of the links a visitor sees, the target of the one that leads the farthest down.
 *
 * @since 0.0.0
 */
export function farthestTarget(): string | undefined {
  return [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
    .filter((link) => link.closest(SAMPLE) === null && isInWindow(link))
    .flatMap((link) => placeOf(link) ?? [])
    .toSorted((one, other) => one.getBoundingClientRect().top - other.getBoundingClientRect().top)
    .at(-1)?.id;
}

/**
 * What the outline of the page is called, when it has one. A phone has a button of that name in its place.
 *
 * @since 0.0.0
 */
export function outlineName(): string | undefined {
  const outline = [...document.querySelectorAll("aside nav[aria-label]")].find((navigation) =>
    [...navigation.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].some((link) => placeOf(link) !== undefined),
  );

  return outline?.getAttribute("aria-label") ?? undefined;
}

/**
 * Whether an open outline runs past the window, where no one can reach its links.
 *
 * @since 0.0.0
 */
export async function outlinePastWindow(outline: string): Promise<ReadonlyArray<Fault>> {
  const box = document.querySelector(outline);

  if (box === null) {
    return [];
  }

  // It grows as it opens.
  await Promise.allSettled(box.getAnimations().map(({ finished }) => finished));

  const { bottom, top } = box.getBoundingClientRect();
  const by = Math.round(Math.max(-top, bottom - innerHeight));

  return by > 0 ? [{ detail: `by ${String(by)}px`, name: "the open outline runs past the window" }] : [];
}

/**
 * The target of the last link of an open outline that a visitor sees.
 *
 * @since 0.0.0
 */
export function lastTargetIn(outline: string): string | undefined {
  return [...document.querySelectorAll<HTMLAnchorElement>(`${outline} a[href^="#"]`)]
    .filter(isInWindow)
    .flatMap((link) => placeOf(link) ?? [])
    .at(-1)?.id;
}

/**
 * Waits until the page rests, and tells whether `link` has brought the heading `id` to the place under the header.
 *
 * @since 0.0.0
 */
export async function missedTarget(link: string, id: string): Promise<ReadonlyArray<Fault>> {
  let last = scrollY;
  let since = performance.now();

  await until(() => {
    if (scrollY !== last) {
      last = scrollY;
      since = performance.now();
    }

    return performance.now() - since > REST_MS;
  }, REST_LIMIT_MS);

  const top = document.getElementById(id)?.getBoundingClientRect().top ?? Number.NaN;
  const under = document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0;
  // The last headings of a page cannot come up to the header.
  const isAtEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const isReached = top >= under - 1 && (top <= under + ROOM || (isAtEnd && top < innerHeight));

  return isReached
    ? []
    : [
        {
          detail: `${String(Math.round(top))}px from the top, under a header of ${String(under)}px`,
          name: `${link} #${id} ends at another place`,
        },
      ];
}
