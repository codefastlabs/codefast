import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import { ArrowRightIcon, CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";
import { Children } from "react";

/**
 * Props for {@link Chain}.
 *
 * @since 0.0.1
 */
export interface ChainProps extends TagProps<"Chain"> {
  readonly children?: ReactNode;
}

/** The most cards that stand beside each other in the article's width; a longer chain is upright at every width. */
const MOST_IN_A_ROW = 3;

/**
 * What needs what, in order: cards joined by arrows, side by side from 768px and upright below it, over a caption that
 * says what the arrows mean.
 *
 * @since 0.0.1
 */
export function Chain({ caption, children }: ChainProps): JSX.Element {
  const isUpright = Children.toArray(children).length > MOST_IN_A_ROW;

  return (
    <figure className="not-prose m-0 flex flex-col gap-3">
      <ol
        className={cn("group/chain m-0 flex list-none flex-col gap-7 p-0", !isUpright && "md:flex-row md:gap-8")}
        data-upright={isUpright ? "" : undefined}
      >
        {children}
      </ol>
      <figcaption className="text-xs font-medium text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

/**
 * Props for {@link ChainLink}.
 *
 * @since 0.0.1
 */
export type ChainLinkProps = TagProps<"ChainLink">;

const CARD_TONE = {
  fault: "border-destructive inset-ring-1 inset-ring-destructive",
  picked: "border-primary inset-ring-1 inset-ring-primary",
} as const;

const TEXT_TONE = { fault: "text-destructive", picked: "text-primary" } as const;

/** What a screen reader hears before the note, since the icon and the border say it only to the eye. */
const TONE_WORD = { fault: "At fault: ", picked: "Picked: " } as const;

const TONE_ICON = { fault: CircleAlertIcon, picked: CircleCheckIcon } as const;

/**
 * One card of a {@link Chain}, with the arrow that points at it. A `tone` colors the card and its arrow, puts an icon
 * before the note, and names itself to a screen reader.
 *
 * @since 0.0.1
 */
export function ChainLink({ name, note, tone }: ChainLinkProps): JSX.Element {
  const Icon = tone === undefined ? undefined : TONE_ICON[tone];
  const textTone = tone === undefined ? "text-muted-foreground" : TEXT_TONE[tone];

  return (
    <li
      className={cn(
        "relative flex min-w-0 flex-col gap-0.5 rounded-lg border border-border bg-card px-3 py-2.5 text-card-foreground md:group-not-data-upright/chain:flex-1 first:[&>[data-arrow]]:hidden",
        tone !== undefined && CARD_TONE[tone],
      )}
    >
      <ArrowRightIcon
        aria-hidden
        className={cn(
          "absolute start-4 -top-[23px] size-4 rotate-90 md:group-not-data-upright/chain:-start-[25px] md:group-not-data-upright/chain:top-[calc(50%-8px)] md:group-not-data-upright/chain:rotate-0 md:group-not-data-upright/chain:rtl:-scale-x-100",
          textTone,
        )}
        data-arrow=""
      />
      <span className="font-mono text-sm font-medium wrap-anywhere">{name}</span>
      <span className={cn("inline-flex items-start gap-1 text-xs", textTone)}>
        {Icon === undefined ? null : <Icon aria-hidden className="mt-px size-3.5 shrink-0" />}
        <span>
          {tone === undefined ? null : <span className="sr-only">{TONE_WORD[tone]}</span>}
          {note}
        </span>
      </span>
    </li>
  );
}
