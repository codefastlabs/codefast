import type { TagProps } from "@internal/docs-content/vocabulary";
import type { Context, JSX, ReactNode } from "react";
import { createContext } from "react";

/**
 * Props for {@link FeatureGrid}.
 *
 * @since 0.0.1
 */
export interface FeatureGridProps extends TagProps<"FeatureGrid"> {
  readonly children?: ReactNode;
}

/**
 * How a grid lays out its features.
 *
 * @since 0.0.1
 */
export type FeatureGridVariant = NonNullable<TagProps<"FeatureGrid">["variant"]>;

/**
 * The variant of the grid a `Feature` sits in.
 *
 * @since 0.0.1
 */
export const FeatureGridVariantContext: Context<FeatureGridVariant> = createContext<FeatureGridVariant>("cards");

const COLUMNS_CLASS = "not-prose grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4";

const GRID_CLASS: Readonly<Record<Exclude<FeatureGridVariant, "list">, string>> = {
  cards: COLUMNS_CLASS,
  pairs: "not-prose grid gap-4 md:grid-cols-2",
  panels: COLUMNS_CLASS,
  rows: "not-prose rounded-xl bg-card text-card-foreground shadow-xs ring-1 ring-foreground/10",
};

/**
 * A grid of features: link or feature cards, as many 320px-wide columns as fit, or two to a row as `pairs` for an
 * even set such as problems and their fixes, or as a `list` a description list of terms, as many 280px-wide columns
 * as fit. `panels` sets each feature on a quiet fill instead of a card, and `rows` sets them all in one card, a rule
 * between each two.
 *
 * @since 0.0.1
 */
export function FeatureGrid({ children, variant = "cards" }: FeatureGridProps): JSX.Element {
  return (
    <FeatureGridVariantContext value={variant}>
      {variant === "list" ? (
        <dl className="not-prose grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-6">{children}</dl>
      ) : (
        <ul className={GRID_CLASS[variant]}>{children}</ul>
      )}
    </FeatureGridVariantContext>
  );
}
