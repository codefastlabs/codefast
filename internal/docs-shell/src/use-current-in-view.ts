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
 * The box is checked when it first shows, which for a sidebar can be long after it mounts, and again after another page
 * renders, because the router then puts back where the box was scrolled. On the same page it stays as the reader has it.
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

      let isShown = false;
      // The page on screen may have rendered before the box mounted, which is no reason to move the box again.
      let shownPath = router.state.resolvedLocation?.pathname;

      const observer = new ResizeObserver(() => {
        const wasShown = isShown;

        isShown = box.clientHeight > 0;

        if (isShown && !wasShown) {
          showCurrentEntry(box);
        }
      });
      const unsubscribe = router.subscribe("onRendered", ({ toLocation }) => {
        if (toLocation.pathname !== shownPath) {
          shownPath = toLocation.pathname;
          showCurrentEntry(box);
        }
      });

      observer.observe(box);

      return () => {
        observer.disconnect();
        unsubscribe();
      };
    },
    [router],
  );
}
