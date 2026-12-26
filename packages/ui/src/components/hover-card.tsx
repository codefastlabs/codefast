import * as HoverCardPrimitive from "radix-ui/hover-card";
import type { ComponentProps, JSX } from "react";

import { AfterMount } from "#lib/after-mount";
import { POPUP_ARROW_PADDING, PopupArrow } from "#lib/popup-arrow";
import { behaviorSlot } from "#lib/slot";
import { cn } from "#lib/utils";

// ── Component: HoverCard ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface HoverCardProps extends ComponentProps<typeof HoverCardPrimitive.Root> {
  /**
   * How many milliseconds the card stays after the pointer or the focus leaves.
   *
   * @defaultValue 300
   */
  closeDelay?: ComponentProps<typeof HoverCardPrimitive.Root>["closeDelay"];
  /**
   * How many milliseconds the pointer or the focus rests on the trigger before the card opens.
   *
   * @defaultValue 700
   */
  openDelay?: ComponentProps<typeof HoverCardPrimitive.Root>["openDelay"];
}

/**
 * @since 0.3.16-canary.0
 */
function HoverCard({ ...props }: HoverCardProps): JSX.Element {
  return <HoverCardPrimitive.Root data-slot="hover-card" {...props} />;
}

// ── Component: HoverCardTrigger ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type HoverCardTriggerProps = ComponentProps<typeof HoverCardPrimitive.Trigger>;

/**
 * @since 0.3.16-canary.0
 */
function HoverCardTrigger({ ...props }: HoverCardTriggerProps): JSX.Element {
  return <HoverCardPrimitive.Trigger {...behaviorSlot("hover-card-trigger", props.asChild)} {...props} />;
}

// ── Component: HoverCardContent ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface HoverCardContentProps extends ComponentProps<typeof HoverCardPrimitive.Content> {
  /**
   * The part of the card that lines up with the trigger: its start, its center or its end.
   *
   * @defaultValue `"center"`
   */
  align?: ComponentProps<typeof HoverCardPrimitive.Content>["align"];
  /**
   * How far the arrow stays from the corners, in pixels.
   *
   * @defaultValue 7
   */
  arrowPadding?: ComponentProps<typeof HoverCardPrimitive.Content>["arrowPadding"];
  /**
   * How far it stays from the trigger, in pixels.
   *
   * @defaultValue 4
   */
  sideOffset?: ComponentProps<typeof HoverCardPrimitive.Content>["sideOffset"];
}

/**
 * @since 0.3.16-canary.0
 */
function HoverCardContent({
  align = "center",
  arrowPadding = POPUP_ARROW_PADDING,
  className,
  sideOffset = 4,
  ...props
}: HoverCardContentProps): JSX.Element {
  return (
    <AfterMount>
      <HoverCardPrimitive.Portal data-slot="hover-card-portal">
        <HoverCardPrimitive.Content
          align={align}
          arrowPadding={arrowPadding}
          className={cn(
            "z-50 w-64 origin-(--radix-hover-card-content-transform-origin) rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden ease-snappy data-open:animate-in data-open:animation-duration-popup-in data-open:fade-in-0 data-open:zoom-in-95 data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-popup-out data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:data-side-top:slide-out-to-bottom-2 data-closed:data-side-right:slide-out-to-left-2 data-closed:data-side-bottom:slide-out-to-top-2 data-closed:data-side-left:slide-out-to-right-2",
            className,
          )}
          data-slot="hover-card-content"
          sideOffset={sideOffset}
          {...props}
        />
      </HoverCardPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: HoverCardArrow ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type HoverCardArrowProps = ComponentProps<typeof HoverCardPrimitive.Arrow>;

/**
 * @since 0.3.16-canary.0
 */
function HoverCardArrow({ ...props }: HoverCardArrowProps): JSX.Element {
  return <PopupArrow data-slot="hover-card-arrow" primitive={HoverCardPrimitive.Arrow} {...props} />;
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { HoverCard, HoverCardArrow, HoverCardContent, HoverCardTrigger };
export type { HoverCardArrowProps, HoverCardContentProps, HoverCardProps, HoverCardTriggerProps };
