import { ArrowUpRightIcon } from "lucide-react";
import type { JSX } from "react";

/**
 * The arrow and screen-reader note every link to another site carries.
 */
export function ExternalLinkLabel(): JSX.Element {
  return (
    <>
      <ArrowUpRightIcon aria-hidden className="size-3.5 opacity-60" />
      <span className="sr-only">(opens another site)</span>
    </>
  );
}
