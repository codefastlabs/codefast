import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX } from "react";

import type { BadgeVariants } from "#variants/badge";
import { badgeVariants } from "#variants/badge";

// ── Component: Badge ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface BadgeProps extends ComponentProps<"span">, BadgeVariants {
  /**
   * Gives the badge's look to the one child, such as a link, instead of rendering a `span`.
   *
   * @defaultValue false
   */
  asChild?: boolean;
  /**
   * How much the badge stands out; `destructive` is for what failed. `ghost` has a background only under the pointer,
   * and `link` an underline only there.
   *
   * @defaultValue `"default"`
   */
  variant?: BadgeVariants["variant"];
}

/**
 * @since 0.3.16-canary.0
 */
function Badge({ asChild = false, className, variant = "default", ...props }: BadgeProps): JSX.Element {
  const Component = asChild ? Slot.Root : "span";

  return (
    <Component className={badgeVariants({ className, variant })} data-slot="badge" data-variant={variant} {...props} />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Badge };

export type { BadgeProps };
