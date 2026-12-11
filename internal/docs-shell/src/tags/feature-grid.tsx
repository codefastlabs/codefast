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
 * The variant of the grid a `Feature` sits in.
 *
 * @since 0.0.1
 */
export const FeatureGridVariantContext: Context<"cards" | "list"> = createContext<"cards" | "list">("cards");

/**
 * A grid of features: link or feature cards, as many 320px-wide columns as fit, or as a `list` a description list of
 * terms, as many 280px-wide columns as fit.
 *
 * @since 0.0.1
 */
export function FeatureGrid({ children, variant = "cards" }: FeatureGridProps): JSX.Element {
  return (
    <FeatureGridVariantContext value={variant}>
      {variant === "list" ? (
        <dl className="not-prose grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-6">{children}</dl>
      ) : (
        <ul className="not-prose grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4">{children}</ul>
      )}
    </FeatureGridVariantContext>
  );
}
