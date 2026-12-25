import { ArrowUpRightIcon } from "lucide-react";
import type { JSX } from "react";

/**
 * The arrow and screen-reader note every link to another site carries; a word joiner, on one line with the arrow, keeps
 * it beside the link's last word.
 *
 * @since 0.0.1
 */
export function ExternalLinkLabel(): JSX.Element {
  return (
    <>
      <span className="whitespace-nowrap">
        {"\u2060"}
        <ArrowUpRightIcon aria-hidden className="ms-0.5 inline-block size-3 align-[-1px] rtl:-scale-x-100" />
      </span>
      <span className="sr-only">(opens another site)</span>
    </>
  );
}
