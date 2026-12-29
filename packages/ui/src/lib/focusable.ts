/**
 * An element that can have the focus, once it is given a place in the order.
 *
 * @since 0.20.0
 */
type FocusableElement = HTMLElement | SVGElement;

/**
 * Tells whether what an event names can have the focus.
 *
 * @remarks
 * A part can be drawn into a frame or a second window, whose elements are no `instanceof` a class of this one.
 *
 * @since 0.20.0
 */
function isFocusable(target: EventTarget | null | undefined): target is FocusableElement {
  return target != null && "closest" in target && "focus" in target;
}

export { isFocusable };
export type { FocusableElement };
