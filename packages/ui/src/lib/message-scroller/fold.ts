/**
 * Finds the control that a press on `target` opens something in the list with: a `summary`, or one with
 * `aria-expanded`. There is none when the press closes it.
 *
 * @since 0.20.0
 */
function getFoldControl(target: Element, content: Element): Element | null {
  const control = target.closest("summary, [aria-expanded]");

  return control && content.contains(control) && !isOpen(control) ? control : null;
}

/**
 * Reads how high the thing is that the control has opened, or `null` once it is closed, or when it is no part of the
 * list, as a menu is not. An `aria-controls` need not be there before that, so it is asked for only now.
 *
 * @since 0.20.0
 */
function getOpenFoldHeight(control: Element, content: Element): number | null {
  const panel = isOpen(control) ? (getDetails(control) ?? getControlledElement(control, content)) : null;

  return panel && content.contains(panel) ? getFoldHeight(panel) : null;
}

/**
 * Reads how high the thing is while it is closed: not at all, or as much as a preview of it shows.
 *
 * @since 0.20.0
 */
function getClosedFoldHeight(control: Element, content: Element): number {
  const panel = getDetails(control) ?? getControlledElement(control, content);

  return panel ? getFoldHeight(panel) : 0;
}

function isOpen(control: Element): boolean {
  return getDetails(control)?.open ?? control.getAttribute("aria-expanded") === "true";
}

function getDetails(control: Element): HTMLDetailsElement | null {
  return control.matches("summary") ? control.closest("details") : null;
}

function getControlledElement(control: Element, content: Element): Element | null {
  const ids = control.getAttribute("aria-controls")?.split(" ") ?? [];
  const elements = ids.map((id) => control.ownerDocument.getElementById(id));

  return elements.find((element) => content.contains(element)) ?? null;
}

// To the fraction, since what opens slowly grows by less than a pixel at first.
function getFoldHeight(panel: Element): number {
  return panel.getBoundingClientRect().height;
}

export { getClosedFoldHeight, getFoldControl, getOpenFoldHeight };
