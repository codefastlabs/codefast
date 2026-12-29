/** What a visitor with a keyboard meets: where Tab stops, and whether each stop shows that it has the focus. */

import type { Fault } from "#fault";
import { dropFocus, nameOf, SAMPLE, wordsOf } from "#in-page/dom";

const CONTROL = "a[href], button, input, select, textarea, summary";

/** How far above a stop its focus may show: a card has the ring of the link inside it, a label that of its radio. */
const HOLDER_LEVELS = 6;

/** What is left of a line that a box cuts, before the line counts as gone. */
const ROUNDING = 0.6;

/** How a box says that it scrolls, in each language of the sites. */
const SCROLL_WORDS = /scroll|cuộn/i;

function canScroll(overflow: string): boolean {
  return overflow === "auto" || overflow === "scroll";
}

function labelOf(element: Element): string {
  const ids = element.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
  const labels = [element.getAttribute("aria-label"), ...ids.map((id) => document.getElementById(id)?.textContent)];

  return labels.map((label) => label?.trim() ?? "").join("");
}

/**
 * The faults of the boxes that scroll. A browser lets Tab stop at each that holds no control, so a screen reader has to
 * be told what it is; and one with nothing to scroll has no reason to stop anyone. A demo cannot measure its boxes, so
 * they may stop Tab at any width, but not claim to scroll.
 *
 * @since 0.0.0
 */
export function boxFaults(): ReadonlyArray<Fault> {
  return [...document.body.querySelectorAll<HTMLElement>("*")].flatMap((box) => {
    const { overflowX, overflowY } = getComputedStyle(box);
    const isAcross = canScroll(overflowX);
    const isDown = canScroll(overflowY);

    if ((!isAcross && !isDown) || !box.checkVisibility()) {
      return [];
    }

    const scrolls = (isAcross && box.scrollWidth > box.clientWidth) || (isDown && box.scrollHeight > box.clientHeight);

    if (box.closest(SAMPLE) !== null) {
      return scrolls || !SCROLL_WORDS.test(labelOf(box))
        ? []
        : [{ name: `a box of a demo says that it scrolls, and does not: ${nameOf(box)}` }];
    }

    const isStop = box.hasAttribute("tabindex") && box.tabIndex >= 0;
    const role = box.getAttribute("role") ?? (box.matches("section") ? "region" : "");
    const holdsControl = box.querySelector(`:is(${CONTROL}):not(:disabled), [tabindex="0"]`) !== null;

    if (isStop && !scrolls && ["", "group", "region"].includes(role)) {
      return [{ name: `Tab stops at a box with nothing to scroll: ${nameOf(box)}` }];
    }

    const lacks = [...(role === "" ? ["role"] : []), ...(labelOf(box) === "" ? ["name"] : [])];

    return (isStop || (scrolls && !holdsControl)) && lacks.length > 0
      ? [{ name: `Tab stops at a box without a ${lacks.join(" and a ")}: ${nameOf(box)}` }]
      : [];
  });
}

/** A line around an element: how far out it reaches, and how wide it is. */
interface Ring {
  readonly reach: number;
  readonly stroke: number;
}

/** The outermost ring an element draws, as an outline or as a shadow that only spreads. */
function ringOf(element: Element): Ring | undefined {
  const { boxShadow, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(element);
  const outline = outlineStyle === "none" ? 0 : Number.parseFloat(outlineWidth);
  const shadows = boxShadow.split(/,(?![^(]*\))/).flatMap((shadow) => {
    const [x, y, blur, spread = 0] = (shadow.match(/-?[\d.]+px/g) ?? []).map(Number.parseFloat);
    const isSeen = !/rgba\([^)]*,\s*0\)|\/\s*0\)/.test(shadow);

    return isSeen && x === 0 && y === 0 && blur === 0 && spread > 0
      ? [{ reach: shadow.includes("inset") ? 0 : spread, stroke: spread }]
      : [];
  });

  return [...(outline > 0 ? [{ reach: Number.parseFloat(outlineOffset) + outline, stroke: outline }] : []), ...shadows]
    .toSorted((one, other) => one.reach - other.reach)
    .at(-1);
}

/** All of an element's look that a focus may change. */
function lookOf(element: Element): string {
  const { backgroundColor, borderColor, boxShadow, color, opacity, outline, textDecoration } =
    getComputedStyle(element);

  return [backgroundColor, borderColor, boxShadow, color, opacity, outline, textDecoration].join();
}

/** The first box around `owner` that cuts its ring, at a place where no scrolling brings it into view. */
function cutOf(owner: Element, { reach, stroke }: Ring): string | undefined {
  const { bottom, left, right, top } = owner.getBoundingClientRect();

  for (let box = owner.parentElement; box !== null && box !== document.body; box = box.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(box);
    const edge = box.getBoundingClientRect();
    const isAcross = canScroll(overflowX);
    const isDown = canScroll(overflowY);
    const start = edge.left + box.clientLeft - (isAcross ? box.scrollLeft : 0);
    const end = start + (isAcross ? box.scrollWidth : box.clientWidth);
    const ceiling = edge.top + box.clientTop - (isDown ? box.scrollTop : 0);
    const floor = ceiling + (isDown ? box.scrollHeight : box.clientHeight);
    const seen = stroke - ROUNDING;
    const sides = [
      ...(overflowX !== "visible" && left - reach < start - seen ? ["left"] : []),
      ...(overflowX !== "visible" && right + reach > end + seen ? ["right"] : []),
      ...(overflowY !== "visible" && top - reach < ceiling - seen ? ["top"] : []),
      ...(overflowY !== "visible" && bottom + reach > floor + seen ? ["bottom"] : []),
    ];

    if (sides.length > 0) {
      return `the ${sides.join(" and ")}, by ${nameOf(box)}`;
    }
  }

  return undefined;
}

/** A control that a label stands for is there for screen readers alone, one pixel large. */
function isDrawn(element: Element): boolean {
  const { height, width } = element.getBoundingClientRect();

  return height > 1 && width > 1;
}

/** The elements that may show the focus of a stop: itself, and those around it. */
function holdersOf(stop: Element): ReadonlyArray<Element> {
  const holders: Array<Element> = [];

  for (let holder: Element | null = stop; holder !== null && holders.length <= HOLDER_LEVELS;) {
    holders.push(holder);
    holder = holder.parentElement;
  }

  return holders.filter(isDrawn);
}

/**
 * Moves the focus to each stop of the Tab key as the key does, and names each that does not show it or whose ring is
 * cut.
 *
 * @since 0.0.0
 */
export function focusFaults(): ReadonlyArray<Fault> {
  const still = document.createElement("style");

  still.textContent = "*, ::before, ::after { transition: none !important; animation: none !important; }";
  document.head.append(still);

  const stops = [...document.querySelectorAll<HTMLElement>(`${CONTROL}, [tabindex="0"]`)].filter(
    (stop) =>
      stop.closest(SAMPLE) === null &&
      stop.tabIndex >= 0 &&
      !stop.matches(":disabled") &&
      stop.checkVisibility({ visibilityProperty: true }),
  );
  const faults = stops.flatMap((stop) => {
    // A list of tabs hands a focus on to the tab that is open.
    dropFocus();

    const holders = holdersOf(stop).map((holder) => ({ holder, look: lookOf(holder), ring: ringOf(holder) }));

    stop.focus({ focusVisible: true, preventScroll: true });

    if (document.activeElement !== stop) {
      return [];
    }

    const changed = holders.filter(({ holder, look }) => lookOf(holder) !== look);
    const owner = changed.find(({ holder, ring }) => (ringOf(holder)?.reach ?? ring?.reach) !== ring?.reach)?.holder;
    const ring = owner === undefined ? undefined : ringOf(owner);
    const cut = owner === undefined || ring === undefined ? undefined : cutOf(owner, ring);

    if (changed.length === 0) {
      return [{ name: `the focus does not show: ${nameOf(stop)}` }];
    }

    return cut === undefined ? [] : [{ detail: wordsOf(stop), name: `a focus ring is cut at ${cut}` }];
  });

  still.remove();

  return faults;
}
