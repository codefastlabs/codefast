// Only this file needs it, so a server component can still render the menus that use this.
"use client";

import { useComposedRefs } from "radix-ui/internal";
import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX } from "react";

/** Where the mouse is on the screen; an event that a test makes does not say. */
function getPlace({ screenX, screenY }: PointerEvent): string | undefined {
  return screenX === 0 && screenY === 0 ? undefined : `${screenX} ${screenY}`;
}

/**
 * Ignores what a list gets from a mouse at rest once the list has scrolled for a key, or to its value as it opened.
 */
function watchMouse(list: HTMLElement, ignore: (event: PointerEvent) => void): () => void {
  const ended = new AbortController();
  const options = { capture: true, passive: true, signal: ended.signal };
  let isMouseInUse: boolean | undefined;
  let lastPlace: string | undefined;

  const handlePointer = (event: PointerEvent): void => {
    const place = getPlace(event);

    // Leaving an entry never counts as a movement, so there only the place tells whether the mouse went.
    if (event.movementX !== 0 || event.movementY !== 0 || !place || place !== (lastPlace ?? place)) {
      isMouseInUse = true;
    }

    lastPlace = place;

    if (isMouseInUse === false) {
      ignore(event);
    }
  };
  const handleUse = (): void => {
    isMouseInUse = true;
  };

  list.addEventListener("keydown", () => (isMouseInUse = false), options);
  list.addEventListener("scroll", () => (isMouseInUse ??= false), options);
  list.addEventListener("pointerdown", handleUse, options);
  list.addEventListener("wheel", handleUse, options);
  list.addEventListener("pointermove", handlePointer, { ...options, passive: false });
  list.addEventListener("pointerout", handlePointer, { ...options, passive: false });

  return () => {
    ended.abort();
  };
}

function keepHighlight(list: HTMLElement | null): (() => void) | undefined {
  return list
    ? watchMouse(list, (event) => {
        // Radix leaves an event alone that is prevented.
        event.preventDefault();
      })
    : undefined;
}

/**
 * Keeps the highlight of a menu or a list where the keys have put it, while the mouse rests on it.
 *
 * @remarks
 * As a list scrolls, the browser tells the entry that comes under the mouse of it as if the mouse had moved there.
 *
 * @since 0.20.0
 */
function KeepsHighlight({ ref, ...props }: ComponentProps<typeof Slot.Root>): JSX.Element {
  const composedRef = useComposedRefs(ref, keepHighlight);

  return <Slot.Root {...props} ref={composedRef} />;
}

/**
 * Does the same for a command, as a ref. `cmdk` follows a prevented event too, so its items do not get it.
 *
 * @since 0.20.0
 */
function keepCommandHighlight(command: HTMLElement | null): (() => void) | undefined {
  return command
    ? watchMouse(command, (event) => {
        if (event.type === "pointermove") {
          event.stopPropagation();
        }
      })
    : undefined;
}

export { keepCommandHighlight, KeepsHighlight };
