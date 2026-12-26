import { composeEventHandlers } from "radix-ui/internal";
import type { FocusEvent, FocusEventHandler } from "react";

type FocusableElement = HTMLElement | SVGElement;

/** What holds the focus while it is open. A popover is a dialog too. */
const POPUP_SELECTOR = "[role=menu], [role=dialog], [role=alertdialog]";

/** For each open overlay, the elements to give the focus back to, in the order to try them. */
const origins = new WeakMap<Element, Set<FocusableElement>>();

function isFocusable(target: EventTarget | null): target is FocusableElement {
  return target instanceof HTMLElement || target instanceof SVGElement;
}

/** Lists an element, then what stands in for it once the menu, popover or dialog it is in has closed. */
function withStandIns(element: FocusableElement): ReadonlyArray<FocusableElement> {
  const popup = element.closest<HTMLElement>(POPUP_SELECTOR);

  if (popup === null) {
    return [element];
  }

  // A menu is named by its button, which does not take the focus when a click opens the menu.
  const name = document.getElementById(popup.getAttribute("aria-labelledby") ?? "");
  const isButton = name !== null && popup.matches("[role=menu]") && !popup.contains(name);

  return [element, popup, ...(isButton ? withStandIns(name) : (origins.get(popup) ?? []))];
}

/**
 * Notes what has the focus as it enters an overlay for the first time.
 *
 * @remarks
 * `onOpenAutoFocus` would come too late: it does not run when a field in the overlay has `autoFocus`.
 *
 * @since 0.19.0
 */
function noteFocusOrigin({ currentTarget: overlay, relatedTarget: origin }: FocusEvent<HTMLElement>): void {
  if (!origins.has(overlay)) {
    origins.set(overlay, new Set(isFocusable(origin) ? withStandIns(origin) : []));
  }
}

/**
 * Notes what the focus trap takes the focus back from, such as the button that a closing menu gives it to.
 */
function noteFocusRefusal({ currentTarget: overlay, relatedTarget: next, target }: FocusEvent<HTMLElement>): void {
  if (isFocusable(next) && overlay.contains(target) && !overlay.contains(next)) {
    origins.get(overlay)?.add(next);
  }
}

/**
 * Gives the focus of a closed overlay back, unless something has it by then.
 */
function giveFocusBack({ currentTarget: overlay }: Event): void {
  const elements = origins.get(overlay as Element) ?? [];

  // Radix gives it to the trigger part, if there is one, right after this handler.
  queueMicrotask(() => {
    // One that opened as this one was removed found nothing with the focus, so it gives it back in this one's place.
    const nextOverlay = document.activeElement?.closest(POPUP_SELECTOR);

    for (const element of elements) {
      if (nextOverlay) {
        origins.get(nextOverlay)?.add(element);
      } else if (document.activeElement === document.body) {
        // One that is gone, hidden or disabled does not take it.
        element.focus({ preventScroll: true });
      }
    }
  });
}

interface FocusReturnProps {
  onBlur?: FocusEventHandler<HTMLDivElement> | undefined;
  onCloseAutoFocus?: ((event: Event) => void) | undefined;
  onFocus?: FocusEventHandler<HTMLDivElement> | undefined;
}

/**
 * Makes a dialog's content give the focus back to what had it when the dialog opened, which Radix does for a trigger
 * part only.
 *
 * @since 0.19.0
 */
function withFocusReturn<Props extends FocusReturnProps>({
  onBlur,
  onCloseAutoFocus,
  onFocus,
  ...props
}: Props): Omit<Props, keyof FocusReturnProps> & Required<FocusReturnProps> {
  return {
    ...props,
    onBlur: composeEventHandlers(onBlur, noteFocusRefusal),
    onCloseAutoFocus: composeEventHandlers(onCloseAutoFocus, giveFocusBack),
    onFocus: composeEventHandlers(onFocus, noteFocusOrigin),
  };
}

export { noteFocusOrigin, withFocusReturn };
