import type { RefObject } from "react";
import { useEffect, useEffectEvent } from "react";

/** The form of a field, or the one around a group of fields. */
function formOf(field: HTMLElement | null): HTMLFormElement | null | undefined {
  return field && "form" in field ? (field as HTMLInputElement).form : field?.closest("form");
}

/**
 * Runs a callback when the form around a field is reset, unless the app prevents that.
 *
 * @remarks
 * The app can prevent it in any listener of its own, so only the end of the event is late enough to ask.
 *
 * @since 0.20.0
 */
function useFormReset(fieldRef: RefObject<HTMLElement | null>, onReset: () => void): void {
  const handleReset = useEffectEvent(onReset);

  useEffect(() => {
    const field = fieldRef.current;
    // Its form can be outside its own tree, as for a layer that is not on the page yet.
    const nodes = field ? [field.getRootNode(), field.ownerDocument] : [];
    let callOff: (() => void) | undefined;

    const start = (event: Event): void => {
      if (event.target !== formOf(fieldRef.current)) {
        return;
      }

      const end = event.composedPath().at(-1);

      const finish = (endEvent: Event): void => {
        if (endEvent !== event) {
          return;
        }

        callOff?.();

        if (!event.defaultPrevented) {
          handleReset();
        }
      };

      // Two resets in one task are one to the field.
      callOff?.();
      end?.addEventListener("reset", finish);

      // For an app that stops the event on its way.
      const task = setTimeout(finish, 0, event);

      callOff = (): void => {
        end?.removeEventListener("reset", finish);
        clearTimeout(task);
      };
    };

    for (const node of nodes) {
      node.addEventListener("reset", start, true);
    }

    return (): void => {
      callOff?.();

      for (const node of nodes) {
        node.removeEventListener("reset", start, true);
      }
    };
  }, [fieldRef]);
}

export { useFormReset };
