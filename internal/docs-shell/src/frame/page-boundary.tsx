import type { ComponentType, JSX, ReactNode } from "react";
import { memo, Suspense } from "react";

/**
 * Props for {@link PageBoundary}.
 *
 * @since 0.0.4
 */
export interface PageBoundaryProps {
  readonly children: ReactNode;
  /** The slug of the page, which alone decides whether there is anything new to draw. */
  readonly slug: string;
}

/**
 * Draws a page once, and leaves it as the server drew it until its scripts have come, with everything around it at
 * work ([decision](../../DECISIONS.md#a-page-outlives-its-scripts)).
 *
 * @remarks
 * The router draws the open page again at a press on a `#fragment` link. React answers an update to a part of the page
 * that still waits, for its script or to scroll into view, by dropping what the server drew of it. One page's content
 * never changes in a build, so the slug decides.
 *
 * @since 0.0.4
 */
export const PageBoundary: ComponentType<PageBoundaryProps> = memo(
  function PageBoundary({ children }: PageBoundaryProps): JSX.Element {
    return <Suspense fallback={null}>{children}</Suspense>;
  },
  (before, after) => before.slug === after.slug,
);
