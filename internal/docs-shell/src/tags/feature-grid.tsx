import type { JSX, ReactNode } from "react";

/**
 * Props for {@link FeatureGrid}.
 */
export interface FeatureGridProps {
  readonly children?: ReactNode;
}

/**
 * A grid of feature or link cards, as many 320px-wide columns as fit.
 */
export function FeatureGrid({ children }: FeatureGridProps): JSX.Element {
  return <ul className="not-prose grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4">{children}</ul>;
}
