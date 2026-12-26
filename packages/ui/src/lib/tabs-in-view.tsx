// Only this file needs it, so a server component can still render the list that uses this.
"use client";

import * as Slot from "radix-ui/slot";
import type { JSX, ReactElement } from "react";

/** How much of the next tab shows beside the one in view, in pixels, so that people see there is more. */
const PEEK = 32;

interface TabsInViewProps {
  /** The list of tabs. */
  readonly children: ReactElement;
}

function showTab(list: HTMLElement, tab: Element | null): void {
  if (!tab) {
    return;
  }

  const view = list.getBoundingClientRect();
  const { left, right } = tab.getBoundingClientRect();
  const before = left - PEEK - view.left;
  const after = right + PEEK - view.right;

  list.scrollLeft += before < 0 ? before : Math.max(after, 0);
}

function followTabs(list: HTMLElement | null): (() => void) | undefined {
  if (!list || typeof ResizeObserver === "undefined") {
    return undefined;
  }

  const sizes = new ResizeObserver(() => {
    list.toggleAttribute("data-overflowing", list.scrollWidth > list.clientWidth);
    showTab(list, list.querySelector('[role="tab"][data-state="active"]'));
  });
  const handleChange = (): void => {
    sizes.disconnect();

    // The first report comes at once, and one tab can grow while the list, as wide as it can be, does not.
    for (const element of [list, ...list.children]) {
      sizes.observe(element);
    }
  };
  const changes = new MutationObserver(handleChange);
  // Focus alone leaves a tab that is partly in view where it is.
  const handleFocusIn = ({ target }: FocusEvent): void => {
    showTab(list, target instanceof Element ? target.closest('[role="tab"]') : null);
  };

  handleChange();
  changes.observe(list, { attributeFilter: ["data-state"], childList: true, subtree: true });
  list.addEventListener("focusin", handleFocusIn);

  return () => {
    sizes.disconnect();
    changes.disconnect();
    list.removeEventListener("focusin", handleFocusIn);
  };
}

/**
 * Marks a list of tabs that is wider than its place, which then scrolls, and keeps the active tab and the focused one in
 * view.
 *
 * @remarks
 * A list that always scrolled would cut off what an app draws past its edges, such as a bar or a larger target.
 */
function TabsInView({ children }: TabsInViewProps): JSX.Element {
  return <Slot.Root ref={followTabs}>{children}</Slot.Root>;
}

export { TabsInView };
