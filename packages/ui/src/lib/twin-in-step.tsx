// Only this file needs it, so a server component can still render the controls that use this.
"use client";

import * as Slot from "radix-ui/slot";
import type { JSX, ReactElement } from "react";

import { sendFormOnEnter } from "#lib/send-form-on-enter";

/** The native control that carries the value of a Radix one to its form. */
const TWIN_SELECTOR = "input[aria-hidden=true], select[aria-hidden=true]";

/** The controls that React has started. A browser gives a twin an earlier state only before that. */
const startedControls = new WeakSet<HTMLElement>();

interface TwinInStepProps {
  /** The control, whose hidden twin comes right after it. */
  readonly children: ReactElement;
  /** Whether Enter sends the form, as on a native box. A switch and a select use the key themselves. */
  readonly sendsForm?: boolean | undefined;
}

/** Brings the twin to the lower edge of its control: the browser's message points at it, wherever its row left it. */
function putTwinUnder(control: HTMLElement, twin: HTMLElement): void {
  twin.style.translate = "none";

  const to = control.getBoundingClientRect();
  const from = twin.getBoundingClientRect();

  twin.style.translate = `${to.left + to.width / 2 - from.left - from.width / 2}px ${to.bottom - from.bottom}px`;
}

/** Drops the state that a browser puts back into the twin alone, after Back or a reload of a page from a server. */
function dropRestoredState(control: HTMLElement): void {
  // Another `ref` from the app comes here again, when the twin may have a change to report.
  if (startedControls.has(control)) {
    return;
  }

  startedControls.add(control);

  const twin = control.nextElementSibling as HTMLInputElement | null;

  if (twin?.matches("input[aria-hidden=true]")) {
    // Some browsers restore the page only after this, and then pass the twin over.
    twin.setAttribute("autocomplete", "off");
    twin.checked = control.getAttribute("aria-checked") === "true";
  }
}

/** Whether a radio has lost its mark to another one, whose twin has yet to tell the form. */
function hasLostMark(control: HTMLElement): boolean {
  const marked = control.matches("[role=radio][aria-checked=false]")
    ? control.closest("[role=radiogroup]")?.querySelector("[role=radio][aria-checked=true]")
    : null;
  const twin = marked?.nextElementSibling as HTMLInputElement | null | undefined;

  return twin?.checked === false;
}

function keepInStep(control: HTMLElement | null): (() => void) | undefined {
  const parent = control?.parentElement;

  if (!control || !parent) {
    return undefined;
  }

  dropRestoredState(control);

  const handleFocusIn = ({ target }: FocusEvent): void => {
    const twin = control.nextElementSibling as HTMLElement | null;

    if (target !== twin || !twin?.matches(TWIN_SELECTOR)) {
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

  const handleReport = ({ target }: Event): void => {
    const twin = control.nextElementSibling as HTMLInputElement | null;

    if (twin && target === twin && hasLostMark(control)) {
      // React has now seen this state, and takes the event for no change.
      twin.checked = false;
    }
  };

  parent.addEventListener("focusin", handleFocusIn);
  parent.addEventListener("click", handleReport, true);

  return () => {
    parent.removeEventListener("focusin", handleFocusIn);
    parent.removeEventListener("click", handleReport, true);
  };
}

/**
 * Keeps a control and its hidden twin in step where the browser deals with the twin alone.
 *
 * @remarks
 * The control gets the focus of a twin that has no value when the form is sent, since a key there changes the twin
 * alone. The twin starts from what the control shows. Of two radios that change, the one with the mark tells the form:
 * Radix has both do it, and the form would have no value at the first.
 *
 * @since 0.19.0
 */
function TwinInStep({ children, sendsForm = false }: TwinInStepProps): JSX.Element {
  return (
    <Slot.Root ref={keepInStep} {...(sendsForm && { onKeyDown: sendFormOnEnter })}>
      {children}
    </Slot.Root>
  );
}

export { TwinInStep };
