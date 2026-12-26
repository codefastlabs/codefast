import type * as PopoverPrimitive from "radix-ui/popover";
import type { ComponentProps, ComponentType, JSX } from "react";

import { cn } from "#lib/utils";

/**
 * The room an arrow leaves at each end of its panel, in pixels.
 *
 * @remarks Enough to clear the rounded corners, and no more than a popup in line with the smallest button has.
 *
 * @since 0.19.0
 */
const POPUP_ARROW_PADDING = 7;

interface PopupArrowProps extends ComponentProps<typeof PopoverPrimitive.Arrow> {
  /** The Radix arrow of the popup this one points from. */
  primitive: ComponentType<ComponentProps<typeof PopoverPrimitive.Arrow>>;
}

/**
 * Draws a popup's arrow in its panel's color, and continues the panel's outline around it.
 *
 * @remarks The line is twice as wide as the outline, since the fill covers its inner half, and is clipped where the
 * panel's own outline runs. A shape given with `asChild` takes only the color.
 *
 * @since 0.19.0
 */
function PopupArrow({ className, primitive: Arrow, ...props }: PopupArrowProps): JSX.Element {
  return (
    <Arrow
      className={cn(
        "fill-popover",
        !props.asChild &&
          "overflow-visible stroke-foreground/10 stroke-2 [clip-path:polygon(0_0,100%_0,calc(100%-1px)_1px,120%_1px,120%_150%,-20%_150%,-20%_1px,1px_1px)] [paint-order:stroke] *:[vector-effect:non-scaling-stroke]",
        className,
      )}
      {...props}
    />
  );
}

export { POPUP_ARROW_PADDING, PopupArrow };
