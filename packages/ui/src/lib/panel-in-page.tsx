// Only this file needs it, so a server component can still render the menu that uses this.
"use client";

import * as Slot from "radix-ui/slot";
import type { JSX, ReactElement } from "react";

/** The room between a panel and the edge of the page when neither end of the menu can hold it, in pixels. */
const PAGE_MARGIN = 8;

interface PanelInPageProps {
  /** The box all panels share, or a panel that opens under its own trigger. */
  readonly children: ReactElement;
}

function placeInPage(box: HTMLElement, width: number): void {
  const anchor = box.offsetParent;

  if (!anchor) {
    return;
  }

  const page = box.ownerDocument.documentElement.clientWidth;
  const { left, right } = anchor.getBoundingClientRect();
  const isRtl = getComputedStyle(box).direction === "rtl";
  const [start, end] = isRtl ? [right - width, left] : [left, right - width];
  const isInPage = (x: number): boolean => x >= 0 && x + width <= page;
  const place = [start, end].find(isInPage) ?? Math.max(0, Math.min(start, page - width - PAGE_MARGIN));

  box.style.translate = `${place - start}px`;
}

function keepInPage(panel: HTMLElement | null): (() => void) | undefined {
  const parent = panel?.parentElement;

  if (!parent || typeof ResizeObserver === "undefined" || parent.closest('[data-slot="navigation-menu-viewport"]')) {
    return undefined;
  }

  const box = panel.dataset["slot"] === "navigation-menu-viewport" ? parent : panel;
  const sizes = new ResizeObserver(() => {
    placeInPage(box, panel.offsetWidth);
  });

  sizes.observe(panel);
  sizes.observe(panel.ownerDocument.documentElement);

  return () => {
    sizes.disconnect();
  };
}

/**
 * Lines a panel up with the end of its menu when the page has no room for it from the start.
 *
 * @since 0.20.0
 */
function PanelInPage({ children }: PanelInPageProps): JSX.Element {
  return <Slot.Root ref={keepInPage}>{children}</Slot.Root>;
}

export { PanelInPage };
