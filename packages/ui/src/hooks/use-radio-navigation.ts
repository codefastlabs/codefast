import type { FocusEventHandler, KeyboardEventHandler } from "react";
import { useRef } from "react";

/** The keys on which Radix moves the focus and leaves the check behind. It checks what an arrow key focuses itself. */
const UNCHECKED_KEYS = new Set(["End", "Home", "PageDown", "PageUp"]);

interface GivenHandlers {
  readonly onFocus: FocusEventHandler<HTMLDivElement> | undefined;
  readonly onKeyDown: KeyboardEventHandler<HTMLDivElement> | undefined;
}

interface UseRadioNavigationResult {
  readonly onFocus: FocusEventHandler<HTMLDivElement>;
  readonly onKeyDown: KeyboardEventHandler<HTMLDivElement>;
}

/**
 * Checks the radio that Home, End, Page Up or Page Down moves the focus to.
 *
 * @param givenHandlers - The handlers the group has already, which run first.
 * @returns The props to spread on the group, after its others.
 *
 * @since 0.19.0
 */
function useRadioNavigation({ onFocus, onKeyDown }: GivenHandlers): UseRadioNavigationResult {
  const pendingMovesRef = useRef(0);

  return {
    onFocus: (event) => {
      onFocus?.(event);

      if (pendingMovesRef.current > 0 && event.target.matches('[role="radio"][aria-checked="false"]')) {
        event.target.click();
      }
    },
    onKeyDown: (event) => {
      onKeyDown?.(event);

      if (!UNCHECKED_KEYS.has(event.key)) {
        return;
      }

      // The item has queued its move by the time the event gets here, so the count drops after it. A count and not a
      // flag, since a second key can arrive before the first one has moved the focus.
      pendingMovesRef.current += 1;
      setTimeout(() => {
        pendingMovesRef.current -= 1;
      });
    },
  };
}

export { useRadioNavigation };
