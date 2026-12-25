import type { InjectedTagProps } from "@internal/docs-content/vocabulary";
import type { JSX } from "react";
import { useId } from "react";

import { DEMO_CARD_CLASS, DemoThumbnail } from "#components/demo-thumbnail";
import { SiteLink } from "#components/site-link";
import { withInlineCode } from "#tags/feature";

/**
 * Props for {@link Related}.
 *
 * @since 0.0.1
 */
export type RelatedProps = InjectedTagProps["Related"];

/**
 * The components a page points on to, each a card with its first demo as the thumbnail and the reason to open it, which
 * describes the card's link; as many 200px-wide columns as fit.
 *
 * @since 0.0.1
 */
export function Related({ pages }: RelatedProps): JSX.Element {
  const id = useId();

  return (
    <ul className="not-prose grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-4">
      {pages.map((page, index) => (
        <li className={DEMO_CARD_CLASS} key={page.href}>
          <DemoThumbnail className="h-24 p-3" demo={page.demo} />
          <div className="flex flex-col gap-1 p-3 text-sm">
            <SiteLink
              aria-describedby={`${id}-${index}`}
              className="font-medium outline-none after:absolute after:inset-0"
              to={page.href}
            >
              {page.title}
            </SiteLink>
            <p className="text-pretty text-muted-foreground" id={`${id}-${index}`}>
              {withInlineCode(page.reason)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
