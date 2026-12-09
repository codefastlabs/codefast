import type { TagProps } from "@internal/docs-content/vocabulary";
import { Link } from "@tanstack/react-router";
import type { JSX } from "react";

import { linkKind } from "#page-kind";

/**
 * Props for {@link Feature}.
 */
export type FeatureProps = TagProps<"Feature">;

const CARD_CLASS = "flex w-full flex-col gap-1 rounded-xl bg-card p-3 shadow-xs ring-1 ring-foreground/10";

/**
 * One card of a {@link FeatureGrid}; with `href` the whole card links to the page that explains it, and names that
 * page's kind ("Example 03", "Explanation", "API") above its title.
 */
export function Feature({ description, href, title }: FeatureProps): JSX.Element {
  const kind = href === undefined ? undefined : linkKind(href);
  const body = (
    <>
      {kind === undefined ? null : <span className="text-xs font-medium text-muted-foreground">{kind}</span>}
      <span className="text-sm font-medium text-foreground">{title}</span>
      <span className="text-sm text-muted-foreground">{description}</span>
    </>
  );

  return (
    <li className="flex">
      {href === undefined ? (
        <div className={CARD_CLASS}>{body}</div>
      ) : (
        <Link
          className={`${CARD_CLASS} transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring`}
          to={href}
        >
          {body}
        </Link>
      )}
    </li>
  );
}
