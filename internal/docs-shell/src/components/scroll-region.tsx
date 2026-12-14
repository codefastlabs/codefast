import type { HTMLAttributes, JSX } from "react";

/**
 * Props for {@link ScrollRegion}: the element's attributes, without `tabIndex`, which the region sets.
 */
export interface ScrollRegionProps extends Omit<HTMLAttributes<HTMLElement>, "tabIndex"> {
  /** The element that scrolls: `pre` for code, `section` for a table or figure wider than the page, `code` inline. */
  readonly as: "code" | "pre" | "section";
}

/**
 * An element whose content can overflow and scroll, made reachable by keyboard so a reader without a pointer can scroll
 * it too.
 */
export function ScrollRegion({ as: Element, ...props }: ScrollRegionProps): JSX.Element {
  return <Element {...props} tabIndex={0} />;
}
