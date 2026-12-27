import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";
import { use } from "react";

import { INLINE_CODE_CLASS } from "#components/code/code-styles";
import { SiteLink } from "#components/site-link";
import { useMessages } from "#messages/context";
import { linkKind } from "#page-kind";
import { FeatureGridVariantContext } from "#tags/feature-grid";
import type { FeatureGridVariant } from "#tags/feature-grid";

/**
 * Props for {@link Feature}.
 *
 * @since 0.0.1
 */
export type FeatureProps = TagProps<"Feature">;

/** A title that is one `backtick` span: the name of an option or an export. */
const CODE_TITLE = /^`([^`]+)`$/;

const CARD_CLASS = "flex w-full flex-col gap-1 rounded-xl bg-card p-3 shadow-xs ring-1 ring-foreground/10";

const BOX_CLASS: Readonly<Record<Exclude<FeatureGridVariant, "list">, string>> = {
  cards: CARD_CLASS,
  pairs: CARD_CLASS,
  panels: "flex w-full flex-col gap-1 rounded-xl bg-muted p-4",
  rows: "flex w-full flex-col gap-1 rounded-[inherit] p-4",
};

/** A row rounds the corners it shares with the card around it, so a linked one keeps its fill and focus ring inside. */
const ROW_ITEM_CLASS = "flex not-first:border-t not-first:border-border first:rounded-t-xl last:rounded-b-xl";

/**
 * A feature's description with each `backtick` span set as inline code.
 *
 * @since 0.0.1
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
 * when a step happens; with `problem`, the problem it removes opens the card. A `title` in backticks is a name in code.
 *
 * @since 0.0.1
 */
export function Feature({ description, eyebrow, href, problem, title }: FeatureProps): JSX.Element {
  const messages = useMessages();
  const variant = use(FeatureGridVariantContext);

  if (variant === "list") {
    return (
      <div className="flex flex-col gap-1">
        <dt className="text-sm font-medium">{title}</dt>
        <dd className="text-sm text-muted-foreground">{withInlineCode(description)}</dd>
      </div>
    );
  }

  const codeTitle = CODE_TITLE.exec(title)?.[1];
  const kind = eyebrow ?? (href === undefined ? undefined : linkKind(href, messages));
  const body = (
    <>
      {kind === undefined ? null : <span className="text-xs font-medium text-muted-foreground">{kind}</span>}
      {problem === undefined ? null : <span className="text-sm text-muted-foreground">{withInlineCode(problem)}</span>}
      {codeTitle === undefined ? (
        <span className="text-sm font-medium text-foreground">{title}</span>
      ) : (
        <code className="font-mono text-sm font-medium wrap-anywhere text-foreground">{codeTitle}</code>
      )}
      <span className="text-sm text-muted-foreground">{withInlineCode(description)}</span>
    </>
  );

  return (
    <li className={variant === "rows" ? ROW_ITEM_CLASS : "flex"}>
      {href === undefined ? (
        <div className={BOX_CLASS[variant]}>{body}</div>
      ) : (
        <SiteLink
          className={`${BOX_CLASS[variant]} transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring`}
          to={href}
        >
          {body}
        </SiteLink>
      )}
    </li>
  );
}
