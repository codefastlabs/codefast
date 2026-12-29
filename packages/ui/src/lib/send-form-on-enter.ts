import type { KeyboardEvent as ReactKeyboardEvent } from "react";

/** The control that Enter went down on, until the browser presses it. */
let enteredControl: Element | null = null;

/** The form that a control sends its value to: its hidden field knows, which comes after it or after its frame. */
function formOf(control: Element): HTMLFormElement | null {
  const isThumb = control.getAttribute("role") === "slider";
  const field = (isThumb ? control.parentElement : control)?.nextElementSibling;

  return field?.matches(isThumb ? "input" : "input[aria-hidden=true]") ? (field as HTMLInputElement).form : null;
}

/** Presses the button that a browser presses for someone who sends a form with Enter: the first one that sends it. */
function pressSubmitButton(form: HTMLFormElement): void {
  const buttons = (form.getRootNode() as ParentNode).querySelectorAll<HTMLButtonElement>("button, input");

  [...buttons].find((button) => button.form === form && ["image", "submit"].includes(button.type))?.click();
}

/** Each key counts for itself, whatever has become of the one before. */
function handleKeyDown(): void {
  enteredControl = null;
}

/** Turns the press that the browser makes of Enter on a control into one on the button that sends the form. */
function handleKeyPress(event: Event): void {
  const { currentTarget: root, target } = event;
  const control = enteredControl;

  if (!control || (event as KeyboardEvent).key !== "Enter") {
    return;
  }

  enteredControl = null;

  // The app has moved the focus since the key went down, and nobody pressed what has it now.
  if (target !== control) {
    event.preventDefault();

    return;
  }

  const taken = new AbortController();
  const handleClick = (click: Event): void => {
    if (click.target !== control) {
      return;
    }

    click.preventDefault();
    click.stopImmediatePropagation();
    taken.abort();

    const form = formOf(control);

    if (form) {
      pressSubmitButton(form);
    }
  };

  root?.addEventListener("click", handleClick, { capture: true, signal: taken.signal });
  // The browser presses the control in this task, unless someone prevents it.
  setTimeout(() => {
    taken.abort();
  });
}

/**
 * Sends the form of a control on Enter, as a browser does for a native one.
 *
 * @remarks
 * The control is a button, which the browser presses with Enter once every listener has had the key. That press is the
 * one to take, since it does not come when an app prevents the key, wherever and however it does.
 *
 * @since 0.20.0
 */
function sendFormOnEnter(event: ReactKeyboardEvent<HTMLElement>): void {
  // The rest is left to shortcuts. Firefox presses a button with some of them, and tells the page nothing of the key.
  const isShortcut = event.altKey || event.ctrlKey || event.metaKey;

  if (event.key !== "Enter" || isShortcut || event.defaultPrevented) {
    return;
  }

  const { currentTarget: control } = event;
  const root = control.getRootNode();
  const preventDefault = event.preventDefault.bind(event);

  enteredControl = control;
  root.addEventListener("keydown", handleKeyDown, true);
  root.addEventListener("keypress", handleKeyPress, true);
  // Radix prevents Enter on its boxes right after this, on the same element.
  event.preventDefault = (): void => {
    if (event.currentTarget !== control) {
      preventDefault();
    }
  };
}

export { sendFormOnEnter };
