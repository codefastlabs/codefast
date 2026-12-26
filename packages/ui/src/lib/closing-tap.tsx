// Only this file needs it, so a server component can still render the menus that use this.
"use client";

import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX } from "react";

/** What Radix sends for a press outside a layer, before it closes the layer. */
type PressOutsideEvent = CustomEvent<{ readonly originalEvent: PointerEvent }>;

function endTap({ detail: { originalEvent: press } }: PressOutsideEvent): void {
  const { clientX, clientY } = press;
  const target = press.target as Node;
  const page = target.ownerDocument;

  // A layer that closes on the `click` has let the whole tap pass while the page took none of it.
  if (!page || press.eventPhase === Event.NONE) {
    return;
  }

  const ended = new AbortController();
  const { signal } = ended;
  const handleTouchEnd = (event: TouchEvent): void => {
    ended.abort();

    // The page took no press beside a modal menu, so this one began on the root element or on the overlay of a dialog.
    const isOnTarget = target !== page.documentElement && target === page.elementFromPoint(clientX, clientY);

    // A finger that scrolls the page has no tap to end.
    if (event.cancelable && !isOnTarget) {
      event.preventDefault();
    }
  };

  page.addEventListener("touchend", handleTouchEnd, { passive: false, signal });
  // The press of a mouse has no `touchend`.
  page.addEventListener("pointerdown", () => ended.abort(), { capture: true, signal });
}

const LAYER_PROPS = { onPointerDownOutside: endTap };

/**
 * Keeps the tap that closes a menu from what lies under the finger, around the menu's content.
 *
 * @remarks
 * Radix closes a menu as a finger comes down beside it. The page then takes the rest of the tap.
 */
function ClosingTap(props: ComponentProps<typeof Slot.Root>): JSX.Element {
  return <Slot.Root {...LAYER_PROPS} {...props} />;
}

export { ClosingTap };
