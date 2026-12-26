// Only this file needs it, so a server component can still render the controls that use this.
"use client";

import * as Slot from "radix-ui/slot";
import type { JSX, ReactElement } from "react";

/** The native control that carries the value of a Radix one to its form. */
const TWIN_SELECTOR = "input[aria-hidden=true], select[aria-hidden=true]";

interface RefusedFocusProps {
  /** The control, whose hidden twin comes right after it. */
  readonly children: ReactElement;
}

/** Brings the twin to the lower edge of its control: the browser's message points at it, wherever its row left it. */
function putTwinUnder(control: HTMLElement, twin: HTMLElement): void {
  twin.style.translate = "none";

  const to = control.getBoundingClientRect();
  const from = twin.getBoundingClientRect();

  twin.style.translate = `${to.left + to.width / 2 - from.left - from.width / 2}px ${to.bottom - from.bottom}px`;
}

function takeFocusFromTwin(control: HTMLElement | null): (() => void) | undefined {
  const parent = control?.parentElement;

  if (!control || !parent) {
    return undefined;
  }

  const handleFocusIn = ({ target }: FocusEvent): void => {
    const twin = control.nextElementSibling;

    if (target !== twin || !(twin instanceof HTMLElement) || !twin.matches(TWIN_SELECTOR)) {
      return;
    }

    putTwinUnder(control, twin);
    // The browser shows its message after this event, and would take it down if the focus moved any later.
    control.focus({ focusVisible: true });

    const answered = new AbortController();
    const { signal } = answered;
    const handleAnswer = (): void => {
      answered.abort();
      // Firefox keeps its message, and does not focus the same twin again, until it hears that the twin was left.
      twin.dispatchEvent(new FocusEvent("blur"));
    };

    control.addEventListener("blur", handleAnswer, { signal });
    control.addEventListener("click", handleAnswer, { signal });
  };

  parent.addEventListener("focusin", handleFocusIn);

  return () => {
    parent.removeEventListener("focusin", handleFocusIn);
  };
}

/**
 * Hands a control the focus that the browser gives its hidden twin when it refuses a form for want of a value.
 *
 * @remarks
 * Nobody sees the twin, and a key pressed there changes the twin alone.
 *
 * @since 0.19.0
 */
function RefusedFocus({ children }: RefusedFocusProps): JSX.Element {
  return <Slot.Root ref={takeFocusFromTwin}>{children}</Slot.Root>;
}

export { RefusedFocus };
