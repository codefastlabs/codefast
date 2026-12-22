import type { HTMLAttributes, JSX } from "react";

/**
 * Props for {@link ScrollRegion}: the element's attributes, without `tabIndex`, which the region sets.
 */
export interface ScrollRegionProps extends Omit<HTMLAttributes<HTMLElement>, "tabIndex"> {
  readonly as: "pre" | "section";
}

/**
 * An element whose content can overflow and scroll, reachable by keyboard so a reader without a pointer can scroll it.
 */
export function ScrollRegion({ as: Element, ...props }: ScrollRegionProps): JSX.Element {
  return <Element {...props} tabIndex={0} />;
}
