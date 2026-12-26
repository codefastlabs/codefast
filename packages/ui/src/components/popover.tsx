import { composeEventHandlers } from "radix-ui/internal";
import * as PopoverPrimitive from "radix-ui/popover";
import type { ComponentProps, JSX } from "react";

import { AfterMount } from "#lib/after-mount";
import { noteFocusOrigin } from "#lib/focus-return";
import { NamedByParts, PartId } from "#lib/popover-parts";
import { POPUP_ARROW_PADDING, PopupArrow } from "#lib/popup-arrow";
import { behaviorSlot } from "#lib/slot";
import { cn } from "#lib/utils";

// ── Component: Popover ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface PopoverProps extends ComponentProps<typeof PopoverPrimitive.Root> {
  /**
   * Whether the rest of the page is out of reach while it is open: no clicks, no scrolling, and nothing for a screen
   * reader.
   *
   * @defaultValue false
   */
  modal?: ComponentProps<typeof PopoverPrimitive.Root>["modal"];
}

/**
 * @since 0.3.16-canary.0
 */
function Popover({ ...props }: PopoverProps): JSX.Element {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

// ── Component: PopoverTrigger ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type PopoverTriggerProps = ComponentProps<typeof PopoverPrimitive.Trigger>;

/**
 * @since 0.3.16-canary.0
 */
function PopoverTrigger({ ...props }: PopoverTriggerProps): JSX.Element {
  return <PopoverPrimitive.Trigger {...behaviorSlot("popover-trigger", props.asChild)} {...props} />;
}

// ── Component: PopoverAnchor ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type PopoverAnchorProps = ComponentProps<typeof PopoverPrimitive.Anchor>;

/**
 * @since 0.3.16-canary.0
 */
function PopoverAnchor({ ...props }: PopoverAnchorProps): JSX.Element {
  return <PopoverPrimitive.Anchor {...behaviorSlot("popover-anchor", props.asChild)} {...props} />;
}

// ── Component: PopoverContent ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface PopoverContentProps extends ComponentProps<typeof PopoverPrimitive.Content> {
  /**
   * The part of the popover that lines up with the trigger: its start, its center or its end.
   *
   * @defaultValue `"center"`
   */
  align?: ComponentProps<typeof PopoverPrimitive.Content>["align"];
  /**
   * How far the arrow stays from the corners, in pixels.
   *
   * @defaultValue 7
   */
  arrowPadding?: ComponentProps<typeof PopoverPrimitive.Content>["arrowPadding"];
  /**
   * How far it stays from the trigger, in pixels.
   *
   * @defaultValue 4
   */
  sideOffset?: ComponentProps<typeof PopoverPrimitive.Content>["sideOffset"];
}

/**
 * @since 0.3.16-canary.0
 */
function PopoverContent({
  align = "center",
  arrowPadding = POPUP_ARROW_PADDING,
  className,
  onFocus,
  sideOffset = 4,
  ...props
}: PopoverContentProps): JSX.Element {
  return (
    <AfterMount>
      <PopoverPrimitive.Portal data-slot="popover-portal">
        <NamedByParts>
          <PopoverPrimitive.Content
            align={align}
            arrowPadding={arrowPadding}
            className={cn(
              "z-50 flex w-72 origin-(--radix-popover-content-transform-origin) flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden ease-snappy data-open:animate-in data-open:animation-duration-popup-in data-open:fade-in-0 data-open:zoom-in-95 data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-popup-out data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:data-side-top:slide-out-to-bottom-2 data-closed:data-side-right:slide-out-to-left-2 data-closed:data-side-bottom:slide-out-to-top-2 data-closed:data-side-left:slide-out-to-right-2",
              className,
            )}
            data-slot="popover-content"
            sideOffset={sideOffset}
            // For a dialog opened from here, which outlives the popover.
            onFocus={composeEventHandlers(onFocus, noteFocusOrigin)}
            {...props}
          />
        </NamedByParts>
      </PopoverPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: PopoverArrow ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type PopoverArrowProps = ComponentProps<typeof PopoverPrimitive.Arrow>;

/**
 * @since 0.3.16-canary.0
 */
function PopoverArrow({ ...props }: PopoverArrowProps): JSX.Element {
  return <PopupArrow data-slot="popover-arrow" primitive={PopoverPrimitive.Arrow} {...props} />;
}

// ── Component: PopoverHeader ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type PopoverHeaderProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function PopoverHeader({ className, ...props }: PopoverHeaderProps): JSX.Element {
  return <div className={cn("flex flex-col gap-0.5 text-sm", className)} data-slot="popover-header" {...props} />;
}

// ── Component: PopoverTitle ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type PopoverTitleProps = ComponentProps<typeof PopoverPrimitive.Title>;

/**
 * @since 0.3.16-canary.0
 */
function PopoverTitle({ className, id, ...props }: PopoverTitleProps): JSX.Element {
  return (
    <>
      <PopoverPrimitive.Title
        className={cn("font-medium", className)}
        data-slot="popover-title"
        {...(id === undefined ? {} : { id })}
        {...props}
      />
      <PartId id={id} part="title" />
    </>
  );
}

// ── Component: PopoverDescription ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type PopoverDescriptionProps = ComponentProps<typeof PopoverPrimitive.Description>;

/**
 * @since 0.3.16-canary.0
 */
function PopoverDescription({ className, id, ...props }: PopoverDescriptionProps): JSX.Element {
  return (
    <>
      <PopoverPrimitive.Description
        className={cn("text-muted-foreground", className)}
        data-slot="popover-description"
        {...(id === undefined ? {} : { id })}
        {...props}
      />
      <PartId id={id} part="description" />
    </>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  Popover,
  PopoverAnchor,
  PopoverArrow,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};
export type {
  PopoverAnchorProps,
  PopoverArrowProps,
  PopoverContentProps,
  PopoverDescriptionProps,
  PopoverHeaderProps,
  PopoverProps,
  PopoverTitleProps,
  PopoverTriggerProps,
};
