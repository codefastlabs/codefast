import { ArrowUpRightIcon } from "lucide-react";
import type { JSX } from "react";

import { useMessages } from "#messages/context";

/**
 * What a link to another site says about itself to a screen reader, inside a link that draws its own arrow, or none.
 *
 * @since 0.0.3
 */
export function ExternalLinkNote(): JSX.Element {
  return <span className="sr-only">{useMessages().externalLink}</span>;
}

/**
 * The arrow and screen-reader note a link to another site ends in; a word joiner, on one line with the arrow, keeps it
 * beside the link's last word.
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
      <ExternalLinkNote />
    </>
  );
}
