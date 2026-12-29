import type { TocEntry } from "@internal/docs-content/manifest";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useReducer, useState } from "react";

/** What a browser may round when it scrolls. */
const PIXEL = 1;

/** How far down a link to `heading` scrolls the page, if the page is long enough. */
function placeOf(heading: HTMLElement): number {
  const { scrollMarginTop } = getComputedStyle(heading);

  return globalThis.scrollY + heading.getBoundingClientRect().top - Number.parseFloat(scrollMarginTop);
}

/** How far down the page scrolls at all, less what a browser may round. */
function endOfPage(): number {
  return Math.max(0, document.documentElement.scrollHeight - globalThis.innerHeight - PIXEL);
}

/** Whether the page is where a link to `heading` leads: at its place, or at the end if the page ends before it. */
function isAt(heading: HTMLElement): boolean {
  const end = endOfPage();
  const place = placeOf(heading);

  return place > end ? globalThis.scrollY >= end : Math.abs(globalThis.scrollY - place) <= PIXEL;
}

/**
 * The last heading that the reader has come to, or the first one before any. A page may end before its last headings
 * come up to their places, so near its end the reader counts as further down than it is scrolled.
 */
function headingReached(headings: ReadonlyArray<HTMLElement>): HTMLElement | undefined {
  const last = headings.at(-1);

  if (last === undefined) {
    return undefined;
  }

  const end = endOfPage();
  const scrolled = Math.min(globalThis.scrollY, end);
  // What the page is too short by for the last heading. It is made up for bit by bit, over as long a stretch.
  const missing = Math.max(0, placeOf(last) - end);
  const stretch = Math.min(missing, end);
  const passed = Math.max(0, scrolled - (end - stretch));
  const reached = passed > 0 ? scrolled + (missing * passed) / stretch : scrolled;

  return headings.findLast((heading) => placeOf(heading) <= reached + PIXEL) ?? headings[0];
}

interface CurrentHeading {
  /** The id of the heading, for the outline to mark. */
  readonly current: string | undefined;
  /** To call when an entry of the outline is pressed: the address may name its heading already. */
  readonly onFollow: () => void;
}

/**
 * Tracks the heading the reader is at. The one that a link has led to stays current until the reader scrolls on, even
 * where the page ends before it has come up to its place.
 *
 * @since 0.0.4
 */
export function useCurrentHeading(toc: ReadonlyArray<TocEntry>): CurrentHeading {
  const hash = useLocation({ select: (location) => location.hash });
  const [presses, onFollow] = useReducer((count: number) => count + 1, 0);
  const [current, setCurrent] = useState<string | undefined>(undefined);

  useEffect(() => {
    const headings = toc.flatMap(({ id }) => document.getElementById(id) ?? []);
    let followed = headings.find(({ id }) => id === hash);
    // The router scrolls after it has rendered, so the page may not be there yet.
    let hasArrived = false;

    const update = (): void => {
      const isThere = followed !== undefined && isAt(followed);

      if (hasArrived && !isThere) {
        followed = undefined;
      }

      hasArrived = isThere;
      setCurrent((isThere ? followed : headingReached(headings))?.id);
    };

    update();
    globalThis.addEventListener("scroll", update, { passive: true });

    return () => {
      globalThis.removeEventListener("scroll", update);
    };
  }, [hash, presses, toc]);

  return { current, onFollow };
}
