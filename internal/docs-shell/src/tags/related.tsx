import type { InjectedTagProps } from "@internal/docs-content/vocabulary";
import { Link } from "@tanstack/react-router";
import type { JSX } from "react";

import { DEMO_CARD_CLASS, DemoThumbnail } from "#components/demo-thumbnail";

/**
 * Props for {@link Related}.
 *
 * @since 0.0.1
 */
export type RelatedProps = InjectedTagProps["Related"];

/**
 * The components a page points on to, each a card with its first demo as the thumbnail, as many 200px-wide columns as
 * fit.
 *
 * @since 0.0.1
 */
export function Related({ pages }: RelatedProps): JSX.Element {
  return (
    <ul className="not-prose grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-4">
      {pages.map((page) => (
        <li className={DEMO_CARD_CLASS} key={page.href}>
          <DemoThumbnail className="h-24 p-3" demo={page.demo} />
          <Link className="px-3.5 py-2.5 text-sm font-medium outline-none after:absolute after:inset-0" to={page.href}>
            {page.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
