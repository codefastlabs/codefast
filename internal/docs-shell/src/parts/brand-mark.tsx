import { cn } from "@codefast/ui/lib/utils";
import type { ComponentProps, JSX } from "react";

import { markTiles } from "#site/mark";

/**
 * Props for {@link MarkTiles}.
 *
 * @since 0.0.5
 */
export interface MarkTilesProps {
  /** Whether the mark is 32px or less, whose faint tiles are drawn stronger. */
  readonly isSmall?: boolean | undefined;
}

/**
 * The mark's four tiles inside an `svg` of 64 units, in its colors for the page's appearance.
 *
 * @since 0.0.5
 */
export function MarkTiles({ isSmall = false }: MarkTilesProps): JSX.Element {
  return (
    <>
      {markTiles(isSmall).map(({ fill, opacity, x, y }) => (
        <rect
          key={`${String(x)} ${String(y)}`}
          fill={`var(--mark-${fill})`}
          fillOpacity={opacity}
          height="24"
          rx="6"
          width="24"
          x={x}
          y={y}
        />
      ))}
    </>
  );
}

/**
 * Props for {@link BrandMark}.
 *
 * @since 0.0.1
 */
export type BrandMarkProps = ComponentProps<"svg">;

/**
 * The Codefast mark beside a text that names it, 16px unless a class says else and never more than 32px.
 *
 * @since 0.0.1
 */
export function BrandMark({ className, ...props }: BrandMarkProps): JSX.Element {
  return (
    <svg aria-hidden className={cn("size-4", className)} viewBox="0 0 64 64" {...props}>
      <MarkTiles isSmall />
    </svg>
  );
}

/**
 * Props for {@link Wordmark}.
 *
 * @since 0.0.5
 */
export interface WordmarkProps {
  readonly className?: string | undefined;
}

/**
 * The name beside the mark, its second half in the brand color. It is part of a logo, so no contrast is asked of it
 * (WCAG 1.4.3), and `data-logotype` tells the checks.
 *
 * @since 0.0.5
 */
export function Wordmark({ className }: WordmarkProps): JSX.Element {
  return (
    <span className={cn("text-sm font-semibold tracking-[-0.02em]", className)} data-logotype="">
      codefast<span className="text-(--mark-lead)">labs</span>
    </span>
  );
}
