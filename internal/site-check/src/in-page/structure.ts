/** What is wrong with a page however wide it is: its ids, its links, its marks, its steps and its demos. */

import type { Fault } from "#fault";
import { SAMPLE, wordsOf } from "#in-page/dom";

/** The class of the pages' own prose, whose styles stop at a demo. */
const PROSE = ".docs-prose";

/** What the rounding of a place can come to. A visitor sees more than that. */
const ROUNDING_PX = 0.25;

function pathOf(address: { readonly pathname: string }): string {
  return address.pathname.replace(/\/$/, "");
}

/**
 * The place in this page that a link leads to.
 *
 * @since 0.0.0
 */
export function targetOf(link: HTMLAnchorElement): string {
  return decodeURIComponent(link.hash.slice(1));
}

function repeatedIds(ids: ReadonlyArray<string>): ReadonlyArray<Fault> {
  const repeated = new Set(ids.filter((id, index) => ids.indexOf(id) !== index));

  return [...repeated].map((id) => ({ name: `an id is used twice: ${id}` }));
}

function deadAnchors(ids: ReadonlySet<string>): ReadonlyArray<Fault> {
  const targets = [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
    .filter((link) => link.closest(SAMPLE) === null)
    .map(targetOf);

  return [...new Set(targets)]
    .filter((id) => id !== "" && !ids.has(id))
    .map((id) => ({ name: `a link leads nowhere: #${id}` }));
}

/** Navigation marks at most one link as the current page, and that link leads to it. */
function wrongMarks(): ReadonlyArray<Fault> {
  return [...document.querySelectorAll("nav, [role=navigation]")].flatMap((navigation) => {
    const marked = [...navigation.querySelectorAll<HTMLAnchorElement>('a[aria-current="page"]')].filter(
      (link) => link.closest(SAMPLE) === null,
    );
    const name = navigation.getAttribute("aria-label") ?? "";

    return [
      ...(marked.length > 1
        ? [{ detail: marked.map(wordsOf).join(), name: `"${name}" marks several links as the current page` }]
        : []),
      ...marked
        .filter((link) => pathOf(link) !== pathOf(location))
        .map((link) => ({ detail: link.pathname, name: `"${name}" marks another page as the current one` })),
    ];
  });
}

function showsMarker(item: Element): boolean {
  const { display, listStyleImage, listStyleType } = getComputedStyle(item);

  return display.includes("list-item") && (listStyleType !== "none" || listStyleImage !== "none");
}

/**
 * Safari takes the role from a list that shows no bullets or numbers. It leaves one in navigation alone, and the
 * attribute gives the role back.
 */
function silentLists(): ReadonlyArray<Fault> {
  return [...document.querySelectorAll("ol:not([role]), ul:not([role])")]
    .filter((list) => list.closest(`nav, [role=navigation], ${SAMPLE}`) === null)
    .filter((list) => ![...list.children].some(showsMarker))
    .map((list) => ({ detail: wordsOf(list), name: "a list without bullets has no role" }));
}

/** The number of a step is drawn before its heading, on the line along the start edge of the steps. */
function numbersBesideTheirLine(): ReadonlyArray<Fault> {
  return [...document.querySelectorAll('[data-slot="steps"]')].flatMap((steps) => {
    const { borderLeftWidth, borderRightWidth, direction } = getComputedStyle(steps);
    const { left, right } = steps.getBoundingClientRect();
    const line =
      direction === "rtl"
        ? right - Number.parseFloat(borderRightWidth) / 2
        : left + Number.parseFloat(borderLeftWidth) / 2;

    return [...steps.querySelectorAll(":scope > h3")].flatMap((heading) => {
      const number = getComputedStyle(heading, "::before");
      const start = heading.getBoundingClientRect().left + Number.parseFloat(number.left);
      const beside = Math.abs(start + Number.parseFloat(number.width) / 2 - line);

      // A number that is drawn another way has no place to measure, and fails too.
      return beside <= ROUNDING_PX
        ? []
        : [
            {
              detail: `${wordsOf(heading)}, by ${String(beside)}px`,
              name: "the number of a step stands beside its line",
            },
          ];
    });
  });
}

/** What an element takes up. One with `display: contents` leaves it to its children. */
function sizeOf(element: Element): { readonly height: number; readonly width: number } {
  if (getComputedStyle(element).display !== "contents") {
    return element.getBoundingClientRect();
  }

  const sizes = [...element.children].map(sizeOf);

  return {
    height: Math.max(0, ...sizes.map(({ height }) => height)),
    width: Math.max(0, ...sizes.map(({ width }) => width)),
  };
}

function unseenDemos(): ReadonlyArray<Fault> {
  return [...document.querySelectorAll<HTMLElement>("[data-demo]")]
    .filter((demo) => {
      const frame = demo.querySelector(":scope > iframe");
      // What the demo draws stands in the element that starts it.
      const drawn = frame === null ? [...demo.children].flatMap(({ children }) => [...children]) : [frame];
      const sizes = drawn.map(sizeOf);

      return !sizes.some(({ height, width }) => height > 0 && width > 0);
    })
    .map((demo) => ({ name: `a demo has no size: ${demo.dataset["demo"] ?? ""}` }));
}

/** The selectors of every style rule, each nested one with the selector around it. */
function selectorsIn(rules: CSSRuleList, around?: string): ReadonlyArray<string> {
  return [...rules].flatMap((rule) => {
    if (!(rule instanceof CSSStyleRule)) {
      return "cssRules" in rule && rule.cssRules instanceof CSSRuleList ? selectorsIn(rule.cssRules, around) : [];
    }

    const own = rule.selectorText;
    const nested = own.includes("&") ? own.replaceAll("&", `:is(${around ?? ":root"})`) : `:is(${around ?? ""}) ${own}`;
    const selector = around === undefined ? own : nested;

    return [selector, ...selectorsIn(rule.cssRules, selector)];
  });
}

/** A demo shows a component as an app does, so no style of the page's prose may reach into it. */
function reachedDemos(): ReadonlyArray<Fault> {
  const selectors = [...document.styleSheets]
    .flatMap((sheet) => selectorsIn(sheet.cssRules))
    .filter((selector) => selector.includes(PROSE));

  if (selectors.length === 0) {
    throw new Error(`No style of ${PROSE} to check: has its class another name?`);
  }

  return selectors.flatMap((selector) => {
    const reached = [...document.querySelectorAll(selector)].find(
      (element) => !element.matches("[data-demo]") && element.closest("[data-demo]") !== null,
    );
    const demo = reached?.closest<HTMLElement>("[data-demo]")?.dataset["demo"];

    return demo === undefined ? [] : [{ detail: demo, name: `a style of the page reaches into a demo: ${selector}` }];
  });
}

/**
 * Every fault of this kind.
 *
 * @since 0.0.0
 */
export function structureFaults(): ReadonlyArray<Fault> {
  const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);

  return [
    ...repeatedIds(ids),
    ...deadAnchors(new Set(ids)),
    ...wrongMarks(),
    ...silentLists(),
    ...numbersBesideTheirLine(),
    ...unseenDemos(),
    ...reachedDemos(),
  ];
}
