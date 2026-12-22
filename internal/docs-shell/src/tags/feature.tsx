import type { TagProps } from "@internal/docs-content/vocabulary";
import { Link } from "@tanstack/react-router";
import type { JSX, ReactNode } from "react";
import { use } from "react";

import { INLINE_CODE_CLASS } from "#code-styles";
import { linkKind } from "#page-kind";
import { FeatureGridVariantContext } from "#tags/feature-grid";

/**
 * Props for {@link Feature}.
 */
export type FeatureProps = TagProps<"Feature">;

const CARD_CLASS = "flex w-full flex-col gap-1 rounded-xl bg-card p-3 shadow-xs ring-1 ring-foreground/10";

/**
 * A feature's description with each `backtick` span set as inline code.
 */
export function withInlineCode(text: string): Array<ReactNode> {
  return text.split("`").flatMap((part, index): Array<ReactNode> => {
    if (part === "") {
      return [];
    }

    return index % 2 === 1
      ? [
          <code key={index} className={INLINE_CODE_CLASS}>
            {part}
          </code>,
        ]
      : [part];
  });
}

/**
 * One card of a {@link FeatureGrid}; with `href` the whole card links to the page that explains it, and names that
 * page's kind ("Example 03", "Explanation", "API") above its title, unless `eyebrow` names something else there, such as
 * when a step happens; with `problem`, the problem it removes opens the card.
 */
export function Feature({ description, eyebrow, href, problem, title }: FeatureProps): JSX.Element {
  const variant = use(FeatureGridVariantContext);

  if (variant === "list") {
    return (
      <div className="flex flex-col gap-1">
        <dt className="text-sm font-medium">{title}</dt>
        <dd className="text-sm text-muted-foreground">{withInlineCode(description)}</dd>
      </div>
    );
  }

  const kind = eyebrow ?? (href === undefined ? undefined : linkKind(href));
  const body = (
    <>
      {kind === undefined ? null : <span className="text-xs font-medium text-muted-foreground">{kind}</span>}
      {problem === undefined ? null : <span className="text-sm text-muted-foreground">{withInlineCode(problem)}</span>}
      <span className="text-sm font-medium text-foreground">{title}</span>
      <span className="text-sm text-muted-foreground">{withInlineCode(description)}</span>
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
