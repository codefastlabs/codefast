import type { JSX, ReactNode } from "react";

/**
 * Props for {@link FeatureGrid}.
 */
export interface FeatureGridProps {
  readonly children?: ReactNode;
}

/**
 * The package home's grid of features.
 */
export function FeatureGrid({ children }: FeatureGridProps): JSX.Element {
  return <ul className="not-prose my-10 grid gap-4 sm:grid-cols-2">{children}</ul>;
}
