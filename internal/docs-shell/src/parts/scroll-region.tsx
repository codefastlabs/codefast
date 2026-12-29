import { useScrollTabStop } from "@codefast/ui/hooks/use-scroll-tab-stop";
import { cn } from "@codefast/ui/lib/utils";
import type { HTMLAttributes, JSX } from "react";

/**
 * Props for {@link ScrollRegion}: the element's attributes, without `role` and `tabIndex`, which the region sets.
 *
 * @since 0.0.1
 */
export interface ScrollRegionProps extends Omit<HTMLAttributes<HTMLElement>, "role" | "tabIndex"> {
  /** What a screen reader calls the element while it is a Tab stop, and that it scrolls. */
  readonly "aria-label": string;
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
 * - Its name and its role come and go with the stop: they tell whoever stops there what the arrow keys scroll.
 * - Its focus ring lies inside its own edge, where no frame around it can cut the ring off.
 * - A `pre` is then a `group`, because a name needs a role that takes one; a `section` with a name is a region by itself.
 * - It is positioned, so it also clips what is absolute inside it: a screen reader's text past the edge of a wide table
 *   would widen the page otherwise.
 *
 * @since 0.0.1
 */
export function ScrollRegion({
  "aria-label": label,
  as: Element,
  className,
  ...props
}: ScrollRegionProps): JSX.Element {
  const { ref, tabIndex } = useScrollTabStop<HTMLElement>();
  const isTabStop = tabIndex !== undefined;

  return (
    <Element
      {...props}
      ref={ref}
      aria-label={isTabStop ? label : undefined}
      className={cn("relative focus-visible:-outline-offset-2", className)}
      role={isTabStop && Element === "pre" ? "group" : undefined}
      tabIndex={tabIndex}
    />
  );
}
