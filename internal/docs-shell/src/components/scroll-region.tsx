import { useScrollTabStop } from "@codefast/ui/hooks/use-scroll-tab-stop";
import { cn } from "@codefast/ui/lib/utils";
import type { HTMLAttributes, JSX } from "react";

/**
 * Props for {@link ScrollRegion}: the element's attributes, without `role` and `tabIndex`, which the region sets.
 *
 * @since 0.0.1
 */
export interface ScrollRegionProps extends Omit<HTMLAttributes<HTMLElement>, "role" | "tabIndex"> {
  /** The element that scrolls: `pre` for code, `section` for a table or figure wider than the page. */
  readonly as: "pre" | "section";
}

/**
 * An element whose content can overflow and scroll, made reachable by keyboard so a reader without a pointer can scroll
 * it too.
 *
 * @remarks
 * - It stops the Tab key only while its content overflows and holds nothing else that Tab stops at. A box whose content
 *   fits would be a stop where the arrow keys do nothing.
 * - Its focus ring lies inside its own edge, where no frame around it can cut the ring off.
 * - A `pre` is a `group`, because a name needs a role that takes one; a `section` with a name is a region by itself.
 * - It is positioned, so it also clips what is absolute inside it: a screen reader's text past the edge of a wide table
 *   would widen the page otherwise.
 *
 * @since 0.0.1
 */
export function ScrollRegion({ as: Element, className, ...props }: ScrollRegionProps): JSX.Element {
  return (
    <Element
      {...props}
      {...useScrollTabStop<HTMLElement>()}
      className={cn("relative focus-visible:-outline-offset-2", className)}
      role={Element === "pre" ? "group" : undefined}
    />
  );
}
