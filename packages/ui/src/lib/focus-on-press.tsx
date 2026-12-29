// Only this file needs it, so a server component can still render the menu that uses this.
"use client";

import * as Slot from "radix-ui/slot";
import type { JSX, MouseEvent, ReactElement } from "react";

interface FocusOnPressProps {
  /** The button. */
  readonly children: ReactElement;
}

function takeFocus(event: MouseEvent<HTMLElement>): void {
  event.currentTarget.focus({ preventScroll: true });
}

/**
 * Gives a button the focus when it is pressed, as every browser but Safari does.
 *
 * @remarks
 * With the focus nowhere, Radix sends Tab to the last link of the panel that a trigger opens.
 *
 * @since 0.20.0
 */
function FocusOnPress({ children }: FocusOnPressProps): JSX.Element {
  return <Slot.Root onClick={takeFocus}>{children}</Slot.Root>;
}

export { FocusOnPress };
