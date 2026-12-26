import { useComposedRefs } from "radix-ui/internal";
import type { Ref, RefCallback } from "react";
import { useCallback, useState } from "react";

const TAB_STOP_SELECTOR =
  ":is(a[href], area[href], audio[controls], button, iframe, input:not([type=hidden]), select, summary, textarea, video[controls], [contenteditable]:not([contenteditable=false]), [tabindex]):not(:disabled, [tabindex^='-'], [inert], :scope [inert] *)";

const TAB_STOP_ATTRIBUTES = ["contenteditable", "controls", "disabled", "hidden", "href", "inert", "tabindex", "type"];

function isVisible(element: Element): boolean {
  return element.checkVisibility({ visibilityProperty: true });
}

function needsTabStop(scroller: HTMLElement): boolean {
  // Both sizes are rounded, so they can differ by a pixel where nothing overflows.
  const isOverflowing =
    scroller.scrollHeight - scroller.clientHeight > 1 || scroller.scrollWidth - scroller.clientWidth > 1;

  if (!isOverflowing) {
    return false;
  }

  // Nothing is visible in a closed panel, and nothing reports that it opens, so there every control counts.
  const isInClosedPanel = !isVisible(scroller);

  return !scroller
    .querySelectorAll(TAB_STOP_SELECTOR)
    .values()
    .some((element) => isInClosedPanel || isVisible(element));
}

/**
 * The props {@link useScrollTabStop} gives the element that scrolls.
 *
 * @since 0.18.0
 */
export interface UseScrollTabStopResult<Scroller extends HTMLElement> {
  readonly ref: RefCallback<Scroller>;
  readonly tabIndex: 0 | undefined;
}

/**
 * Makes an element that scrolls a Tab stop while it overflows and holds nothing else Tab can stop at, so the arrow keys
 * can scroll it.
 *
 * @remarks
 * Safari gives such an element no stop, and the focus trap of a dialog passes over the one another browser gives it.
 *
 * @example
 * ```tsx
 * <div className="h-60 overflow-y-auto" {...useScrollTabStop()}>
 *   {text}
 * </div>
 * ```
 *
 * @param givenRef - A ref the element has already.
 * @returns The props to spread on the element.
 *
 * @since 0.18.0
 */
export function useScrollTabStop<Scroller extends HTMLElement>(
  givenRef?: Ref<Scroller>,
): UseScrollTabStopResult<Scroller> {
  const [isTabStop, setIsTabStop] = useState(false);

  const watch = useCallback((scroller: Scroller | null) => {
    if (scroller === null || typeof ResizeObserver === "undefined") {
      return;
    }

    const resizeObserver = new ResizeObserver(() => {
      const isNeeded = needsTabStop(scroller);

      // Without its stop, an element loses the focus it has, and the arrow keys with it.
      setIsTabStop((wasTabStop) => isNeeded || (wasTabStop && scroller === scroller.ownerDocument.activeElement));
    });

    // An element observed anew is reported after the next layout, so this reads again without forcing one.
    const readAgain = (): void => {
      resizeObserver.disconnect();

      for (const element of [scroller, ...scroller.children]) {
        resizeObserver.observe(element);
      }
    };

    const mutationObserver = new MutationObserver(readAgain);

    readAgain();
    mutationObserver.observe(scroller, { attributeFilter: TAB_STOP_ATTRIBUTES, childList: true, subtree: true });

    return () => {
      mutationObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, []);

  return { ref: useComposedRefs(givenRef, watch), tabIndex: isTabStop ? 0 : undefined };
}
