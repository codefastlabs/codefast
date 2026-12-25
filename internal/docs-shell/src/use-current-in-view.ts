import { useRouter } from "@tanstack/react-router";
import type { RefCallback } from "react";
import { useCallback } from "react";

/**
 * Brings the current entry of the navigation in `box` to its middle, unless the box already shows all of it. Only the
 * box scrolls: `scrollIntoView` would move the page too.
 */
function showCurrentEntry(box: HTMLElement): void {
  // The menu lists the site's tabs before the page tree, so the last current entry is the page's own.
  const entry = [...box.querySelectorAll('[aria-current="page"]')].at(-1);

  if (entry === undefined) {
    return;
  }

  const view = box.getBoundingClientRect();
  const row = entry.getBoundingClientRect();

  if (row.top < view.top || row.bottom > view.bottom) {
    box.scrollTop += row.top - view.top - (view.height - row.height) / 2;
  }
}

/**
 * Keeps the entry of the current page in view in a navigation that scrolls on its own: goes on the box that scrolls.
 *
 * @remarks
 * The box is checked when it mounts, and again after each page renders, because the router then puts back where the box
 * was scrolled on the page before. A link to a heading of the same page leaves the box as the reader has it.
 *
 * @since 0.0.1
 */
export function useCurrentInView(): RefCallback<HTMLElement> {
  const router = useRouter();

  return useCallback(
    (box: HTMLElement | null) => {
      if (box === null) {
        return;
      }

      showCurrentEntry(box);

      return router.subscribe("onRendered", ({ hashChanged, pathChanged }) => {
        if (pathChanged || !hashChanged) {
          showCurrentEntry(box);
        }
      });
    },
    [router],
  );
}
