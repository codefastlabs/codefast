import * as Direction from "radix-ui/direction";
import type { ComponentProps } from "react";

// ── Component: DirectionProvider ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.4.0-canary.4
 */
interface DirectionProviderProps extends Omit<ComponentProps<typeof Direction.DirectionProvider>, "dir"> {
  /**
   * The reading direction of the components inside; without one, they keep the direction above the provider.
   */
  dir?: ComponentProps<typeof Direction.DirectionProvider>["dir"] | undefined;
  /**
   * The same as `dir`, and the one that applies when both are given.
   */
  direction?: ComponentProps<typeof Direction.DirectionProvider>["dir"] | undefined;
}

/**
 * @since 0.4.0-canary.4
 */
function DirectionProvider({ dir, direction, children }: DirectionProviderProps) {
  const inheritedDirection = Direction.useDirection();

  return (
    <Direction.DirectionProvider dir={direction ?? dir ?? inheritedDirection}>{children}</Direction.DirectionProvider>
  );
}

/**
 * @since 0.4.0-canary.4
 */
const useDirection = Direction.useDirection;

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { DirectionProvider, useDirection };
export type { DirectionProviderProps };
