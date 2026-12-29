import type { MouseEventHandler, PointerEventHandler } from "react";
import { useRef } from "react";

/** Tells whether a press belongs to what it lands on, such as a link, rather than to the control beside it. */
function isTaken(target: Element, surroundings: Element, control: Element): boolean {
  // React also reports the presses in a popover or a menu opened from there, which lies outside.
  if (!surroundings.contains(target)) {
    return true;
  }

  const taker = target.closest("a[href], button, input, label, select, summary, textarea, [tabindex]");

  if (taker === null || !surroundings.contains(taker)) {
    return false;
  }

  // The control's own label would blur it until the click ends, so the press acts for the control at once.
  return !taker.matches("label") || (taker.control !== null && taker.control !== control);
}

function focus(control: HTMLElement): void {
  control.focus();
}

/**
 * The handlers of the element around or beside a control.
 */
interface UsePressBesideResult {
  /**
   * Acts for the control, unless the press belongs to something else
   */
  handleMouseDown: MouseEventHandler<HTMLElement>;

  /**
   * Notes whether the app prevents the press, so it runs after the app's handler, and for a prevented press too
   */
  handlePointerDown: PointerEventHandler<HTMLElement>;
}

/**
 * Gives a control the focus from a press beside it.
 *
 * @remarks
 * A finger sends `mousedown` only for a tap, while its `pointerdown` can also be the start of a scroll.
 *
 * @param findControl - Finds the control from the element that has the handlers
 * @param activate - What a press does for the control, when that is not the focus
 * @returns The handlers for that element
 *
 * @since 0.20.0
 */
function usePressBeside<Control extends HTMLElement>(
  findControl: (surroundings: HTMLElement) => Control | null | undefined,
  activate: (control: Control) => void = focus,
): UsePressBesideResult {
  /**
   * Whether the app prevented the press, for which Safari on a phone sends a `mousedown` all the same.
   */
  const isPreventedRef = useRef(false);

  const handlePointerDown: PointerEventHandler<HTMLElement> = (event) => {
    isPreventedRef.current = event.defaultPrevented;
  };

  const handleMouseDown: MouseEventHandler<HTMLElement> = (event) => {
    const control = findControl(event.currentTarget);

    if (
      event.defaultPrevented ||
      isPreventedRef.current ||
      !control ||
      isTaken(event.target as Element, event.currentTarget, control)
    ) {
      return;
    }

    // The browser would move the focus to the page, also from a control that has it.
    event.preventDefault();
    activate(control);
  };

  return { handleMouseDown, handlePointerDown };
}

export { usePressBeside };
