// Only this file needs it, so a server component can still render the slider.
"use client";

import * as Slot from "radix-ui/slot";
import type { JSX, ReactElement } from "react";
import { useState } from "react";

import { useFieldsetDisabled } from "#hooks/use-fieldset-disabled";

interface SaysDisabledProps {
  /** The thumb of a slider. */
  readonly children: ReactElement;
  /** Whether the slider itself is disabled. */
  readonly disabled: boolean | undefined;
}

/**
 * Tells a screen reader that a thumb is out of use.
 *
 * @remarks
 * Radix says so on the root of the slider, where nobody hears it: the thumb is what has the role.
 */
function SaysDisabled({ children, disabled = false }: SaysDisabledProps): JSX.Element {
  const [thumb, setThumb] = useState<HTMLElement | null>(null);
  const isFieldsetDisabled = useFieldsetDisabled(thumb);

  return (
    <Slot.Root ref={setThumb} aria-disabled={disabled || isFieldsetDisabled || undefined}>
      {children}
    </Slot.Root>
  );
}

export { SaysDisabled };
