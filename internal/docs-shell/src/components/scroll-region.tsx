import { cn } from "@codefast/ui/lib/utils";
import type { HTMLAttributes, JSX } from "react";

/**
 * Props for {@link ScrollRegion}: the element's attributes, without `tabIndex`, which the region sets.
 *
 * @since 0.0.1
 */
export interface ScrollRegionProps extends Omit<HTMLAttributes<HTMLElement>, "tabIndex"> {
  /** The element that scrolls: `pre` for code, `section` for a table or figure wider than the page, `code` inline. */
  readonly as: "code" | "pre" | "section";
}

/**
 * An element whose content can overflow and scroll, made reachable by keyboard so a reader without a pointer can scroll
 * it too.
 *
 * @remarks It is positioned, so it also clips what is absolute inside it: a screen reader's text past the edge of a wide
 * table would widen the page otherwise.
 *
 * @since 0.0.1
 */
export function ScrollRegion({ as: Element, className, ...props }: ScrollRegionProps): JSX.Element {
  return <Element {...props} className={cn("relative", className)} tabIndex={0} />;
}
