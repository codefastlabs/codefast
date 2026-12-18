import { ArrowUpRightIcon } from "lucide-react";
import type { JSX } from "react";

/**
 * The arrow and screen-reader note every link to another site carries.
 *
 * @since 0.0.1
 */
export function ExternalLinkLabel(): JSX.Element {
  return (
    <>
      <ArrowUpRightIcon aria-hidden className="ms-0.5 inline-block size-3.5 align-[-2px] opacity-60" />
      <span className="sr-only">(opens another site)</span>
    </>
  );
}
