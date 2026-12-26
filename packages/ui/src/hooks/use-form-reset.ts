import type { RefObject } from "react";
import { useEffect, useEffectEvent } from "react";

/**
 * Runs a callback when the form around a field is reset, unless the app prevents that.
 *
 * @remarks
 * React hands the event to the app's `onReset` at the root of its tree, so on the form itself it is too early to ask.
 */
function useFormReset(fieldRef: RefObject<HTMLInputElement | null>, onReset: () => void): void {
  const handleReset = useEffectEvent(onReset);

  useEffect(() => {
    const root = fieldRef.current?.getRootNode();
    let pendingEvent: Event | undefined;

    const finish = (event: Event): void => {
      if (event !== pendingEvent) {
        return;
      }

      pendingEvent = undefined;

      if (!event.defaultPrevented) {
        handleReset();
      }
    };

    const start = (event: Event): void => {
      if (event.target === fieldRef.current?.form) {
        pendingEvent = event;
        // For an app that stops the event on its way to the root.
        setTimeout(finish, 0, event);
      }
    };

    root?.addEventListener("reset", start, true);
    root?.addEventListener("reset", finish);

    return (): void => {
      pendingEvent = undefined;
      root?.removeEventListener("reset", start, true);
      root?.removeEventListener("reset", finish);
    };
  }, [fieldRef]);
}

export { useFormReset };
