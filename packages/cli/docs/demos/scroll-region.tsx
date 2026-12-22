import type { HTMLAttributes, JSX } from "react";

/**
 * An element whose content can overflow and scroll, reachable by keyboard so a reader without a pointer can scroll it.
 */
export function ScrollRegion({
  as: Element,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, "tabIndex"> & { readonly as: "pre" | "section" }): JSX.Element {
  return <Element {...props} tabIndex={0} />;
}
