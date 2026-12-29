// Only this file needs it, so a server component can still render the input group that uses this.
"use client";

import * as Slot from "radix-ui/slot";
import type { JSX, ReactElement } from "react";

import { usePressBeside } from "#hooks/use-press-beside";

interface FocusControlOnPressProps {
  /** The addon. */
  readonly children: ReactElement;
}

function findControl(addon: HTMLElement): HTMLElement | null | undefined {
  const group = addon.parentElement;

  return (
    group?.querySelector<HTMLElement>("[data-slot=input-group-control]") ??
    group?.querySelector<HTMLElement>("input, textarea")
  );
}

/**
 * Gives the control of an input group the focus when the addon beside it is pressed.
 *
 * @since 0.20.0
 */
function FocusControlOnPress({ children }: FocusControlOnPressProps): JSX.Element {
  const { handleMouseDown, handlePointerDown } = usePressBeside(findControl);

  return (
    <Slot.Root onMouseDown={handleMouseDown} onPointerDown={handlePointerDown}>
      {children}
    </Slot.Root>
  );
}

export { FocusControlOnPress };
