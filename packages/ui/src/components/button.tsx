import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX } from "react";

import type { ButtonVariants } from "#variants/button";
import { buttonVariants } from "#variants/button";

// ── Component: Button ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ButtonProps extends ComponentProps<"button">, ButtonVariants {
  /**
   * Gives the look and the props to the one child, such as a link, instead of rendering a `button`.
   *
   * @defaultValue false
   */
  asChild?: boolean;
  /**
   * The height and the padding; the `icon` sizes are squares for an icon alone.
   *
   * @defaultValue `"default"`
   */
  size?: ButtonVariants["size"];
  /**
   * How much the button stands out, from the filled `default` to a `link`, which looks like text.
   *
   * @defaultValue `"default"`
   */
  variant?: ButtonVariants["variant"];
}

/**
 * @since 0.3.16-canary.0
 */
function Button({ asChild = false, className, size, type = "button", variant, ...props }: ButtonProps): JSX.Element {
  const Comp = asChild ? Slot.Root : "button";

  if (asChild) {
    return (
      <Comp
        className={buttonVariants({ className, size, variant })}
        data-size={size}
        data-slot="button"
        data-variant={variant}
        {...props}
      />
    );
  }

  return (
    <button
      className={buttonVariants({ className, size, variant })}
      data-size={size}
      data-slot="button"
      data-variant={variant}
      type={type}
      {...props}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Button };
export type { ButtonProps };
