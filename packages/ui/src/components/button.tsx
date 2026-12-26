import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX } from "react";

import { cn } from "#lib/utils";
import type { ButtonVariants } from "#variants/button";
import { buttonVariants } from "#variants/button";

/** The classes that answer the pointer, which a button that is off goes without: no other class has to undo them. */
const FEEDBACK_CLASS = /(?:^|:)(?:active|hover):/;

// ── Component: Button ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ButtonProps extends ComponentProps<"button">, ButtonVariants {
  /**
   * Tells a screen reader that a press does nothing, and stops the color and the movement that answer the pointer. The
   * button keeps its focus, its tooltip and its `onClick`, so your app ignores the press.
   *
   * @defaultValue false
   */
  "aria-disabled"?: ComponentProps<"button">["aria-disabled"];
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
  const isOff = props["aria-disabled"] === true || props["aria-disabled"] === "true";
  const classNames = isOff
    ? cn(
        buttonVariants({ size, variant })
          .split(" ")
          .filter((name) => !FEEDBACK_CLASS.test(name)),
        className,
      )
    : buttonVariants({ className, size, variant });

  if (asChild) {
    return <Comp className={classNames} data-size={size} data-slot="button" data-variant={variant} {...props} />;
  }

  return (
    <button className={classNames} data-size={size} data-slot="button" data-variant={variant} type={type} {...props} />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Button };
export type { ButtonProps };
