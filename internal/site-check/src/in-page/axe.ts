/** What axe finds, without what a page may have. */

import type { AxeResults, ElementContext, NodeResult, RunOptions } from "axe-core";

import type { Fault } from "#fault";

declare global {
  /** Put here by `axe.min.js`, which each frame of the page loads for itself. */
  var axe: { readonly run: (context: ElementContext, options: RunOptions) => Promise<AxeResults> };
}

/** WCAG 2.2, levels A and AA. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Best practice for axe, not WCAG. A page is walked by its headings, those of its demos among them. */
const OUTLINE_RULE = "heading-order";

/** Holds for the page, not for its demos: what a component calls its parts is a matter of its package. */
const NAME_RULE = "label-content-name-mismatch";

/** What axe reports and no visitor meets, each with why it passes. */
const LET_PASS: ReadonlyArray<{ readonly passes: (element: Element) => boolean; readonly rule: string }> = [
  // A menu that is open in its demo hides the rest of the demo from a screen reader, and holds the keyboard inside it.
  { passes: (element) => element.closest("[data-aria-hidden]") !== null, rule: "aria-hidden-focus" },
  // Radix hands the focus on from this empty stop, which stands between a trigger and its open panel.
  {
    passes: (element) => element.matches('[data-slot="navigation-menu"] span[aria-hidden]:empty'),
    rule: "aria-hidden-focus",
  },
  // WCAG asks no contrast of a logo, and axe cannot know one from other text.
  { passes: (element) => element.closest("[data-logotype]") !== null, rule: "color-contrast" },
  // WCAG asks no contrast of a disabled control's label. axe knows the control only when it is an input.
  {
    passes: (element) => element.closest("label")?.control?.matches(":disabled") === true,
    rule: "color-contrast",
  },
];

/** The element of a result, which axe names by a selector in each frame on the way to it. */
function elementOf({ target }: NodeResult): Element | undefined {
  let root: Document | null | undefined = document;
  let element: Element | undefined;

  for (const selector of target) {
    element = root?.querySelector(String(selector)) ?? undefined;
    root = element instanceof HTMLIFrameElement ? element.contentDocument : undefined;
  }

  return element;
}

function faultsOf({ violations }: AxeResults): ReadonlyArray<Fault> {
  return violations.flatMap(({ help, id, nodes }) =>
    nodes
      .filter((node) => {
        const element = elementOf(node);

        return element === undefined || !LET_PASS.some(({ passes, rule }) => rule === id && passes(element));
      })
      .map((node) => ({
        detail: [...node.any, ...node.all, ...node.none][0]?.message ?? help,
        // React numbers its ids anew in each build.
        name: `${id}: ${node.html.slice(0, 160).replaceAll(/_[Rr]_\w*?_/g, "_R_")}`,
      })),
  );
}

/**
 * Every fault that axe finds in the page and its frames, or in the one part of it that `only` selects.
 *
 * @since 0.0.0
 */
export async function axeFaults(only?: string): Promise<ReadonlyArray<Fault>> {
  const everywhere = await globalThis.axe.run(only ?? document, {
    resultTypes: ["violations"],
    rules: { [NAME_RULE]: { enabled: false }, [OUTLINE_RULE]: { enabled: only === undefined } },
    runOnly: { type: "tag", values: WCAG_TAGS },
  });

  if (only !== undefined) {
    return faultsOf(everywhere);
  }

  const outsideDemos = await globalThis.axe.run(
    { exclude: [["[data-demo]"], ["[data-specimen]"]] },
    { resultTypes: ["violations"], runOnly: { type: "rule", values: [NAME_RULE] } },
  );

  return [...faultsOf(everywhere), ...faultsOf(outsideDemos)];
}

/**
 * The text that is too faint, which is all that a color scheme changes.
 *
 * @since 0.0.0
 */
export async function contrastFaults(): Promise<ReadonlyArray<Fault>> {
  return faultsOf(
    await globalThis.axe.run(document, {
      resultTypes: ["violations"],
      runOnly: { type: "rule", values: ["color-contrast"] },
    }),
  );
}
