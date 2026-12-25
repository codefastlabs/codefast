import * as AspectRatioPrimitive from "radix-ui/aspect-ratio";
import type { ComponentProps, JSX } from "react";

import { behaviorSlot } from "#lib/slot";

// ── Component: AspectRatio ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface AspectRatioProps extends ComponentProps<typeof AspectRatioPrimitive.Root> {
  /**
   * The width divided by the height, such as `16 / 9`.
   *
   * @defaultValue 1
   */
  ratio?: ComponentProps<typeof AspectRatioPrimitive.Root>["ratio"];
}

/**
 * @since 0.3.16-canary.0
 */
function AspectRatio({ ...props }: AspectRatioProps): JSX.Element {
  return <AspectRatioPrimitive.Root {...behaviorSlot("aspect-ratio", props.asChild)} {...props} />;
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { AspectRatio };
export type { AspectRatioProps };
