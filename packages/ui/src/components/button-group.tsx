import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX } from "react";

import { Separator } from "#components/separator";
import { cn } from "#lib/utils";
import type { ButtonGroupVariants } from "#variants/button-group";
import { buttonGroupVariants } from "#variants/button-group";

// ── Component: ButtonGroup ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ButtonGroupProps extends ComponentProps<"div">, ButtonGroupVariants {
  /**
   * Whether the children sit in a row or in a stack.
   *
   * @defaultValue `"horizontal"`
   */
  orientation?: ButtonGroupVariants["orientation"];
}

/**
 * @since 0.3.16-canary.0
 */
function ButtonGroup({ className, orientation, ...props }: ButtonGroupProps): JSX.Element {
  return (
    <div
      className={buttonGroupVariants({ orientation, className })}
      data-orientation={orientation}
      data-slot="button-group"
      role="group"
      {...props}
    />
  );
}

// ── Component: ButtonGroupText ───────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ButtonGroupTextProps extends ComponentProps<"div"> {
  /**
   * Gives the look to the one child, such as a `label`, instead of rendering a `div`.
   *
   * @defaultValue false
   */
  asChild?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function ButtonGroupText({ asChild = false, className, ...props }: ButtonGroupTextProps): JSX.Element {
  const Component = asChild ? Slot.Root : "div";

  return (
    <Component
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-muted px-2.5 text-sm font-medium shadow-xs [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-slot="button-group-text"
      {...props}
    />
  );
}

// ── Component: ButtonGroupSeparator ──────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ButtonGroupSeparatorProps extends ComponentProps<typeof Separator> {
  /**
   * The way the line runs: `vertical` between buttons in a row; a vertical group needs `horizontal`.
   *
   * @defaultValue `"vertical"`
   */
  orientation?: ComponentProps<typeof Separator>["orientation"];
}

/**
 * @since 0.3.16-canary.0
 */
function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: ButtonGroupSeparatorProps): JSX.Element {
  return (
    <Separator
      className={cn(
        "relative self-stretch bg-input data-horizontal:mx-px data-horizontal:w-auto data-vertical:my-px data-vertical:h-auto",
        className,
      )}
      data-slot="button-group-separator"
      orientation={orientation}
      {...props}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText };

export type { ButtonGroupProps, ButtonGroupSeparatorProps, ButtonGroupTextProps };
