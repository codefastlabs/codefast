// Only this file needs it, so a server component can still render the slider.
"use client";

import { composeEventHandlers } from "radix-ui/internal";
import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX, MouseEvent, ReactElement } from "react";

import { sendFormOnEnter } from "#lib/send-form-on-enter";

function dropKeyPress(event: MouseEvent): void {
  // The space bar presses a button, and a thumb has nothing to press.
  if (event.detail === 0) {
    event.stopPropagation();
  }
}

/**
 * The thumb of a slider.
 *
 * @remarks
 * A button, where Radix draws a `span`: a label can name it and lead to it, and a disabled fieldset takes it out of use.
 * It belongs to no form, which would find it beside the hidden field under the same name.
 *
 * @since 0.20.0
 */
function ThumbButton({ onClick, onKeyDown, ...props }: ComponentProps<"button">): JSX.Element {
  return (
    <button
      form=""
      type="button"
      {...props}
      onClick={composeEventHandlers(onClick, dropKeyPress)}
      onKeyDown={composeEventHandlers(onKeyDown, sendFormOnEnter)}
    />
  );
}

function keepFocus(event: MouseEvent): void {
  event.preventDefault();
}

interface KeepsPressedThumbProps {
  /** The root of the slider. */
  readonly children: ReactElement;
}

/**
 * Keeps the focus on the thumb that a press has moved, where a label around the slider gives it to the first one.
 *
 * @since 0.20.0
 */
function KeepsPressedThumb({ children, ...props }: KeepsPressedThumbProps): JSX.Element {
  return (
    <Slot.Root {...props} onClick={keepFocus}>
      {children}
    </Slot.Root>
  );
}

export { KeepsPressedThumb, ThumbButton };
