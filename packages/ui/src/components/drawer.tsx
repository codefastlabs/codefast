import { composeEventHandlers } from "radix-ui/internal";
import type { ComponentProps, JSX, PointerEvent } from "react";
import { createContext, use, useMemo } from "react";
import { Drawer as DrawerPrimitive } from "vaul";

import { useDirection } from "#components/direction";
import { useScrollTabStop } from "#hooks/use-scroll-tab-stop";
import { AfterMount } from "#lib/after-mount";
import { withFocusReturn } from "#lib/focus-return";
import { behaviorSlot } from "#lib/slot";
import type { VariantProps } from "#lib/utils";
import { cn } from "#lib/utils";
import { buttonVariants } from "#variants/button";

/** Maps each direction to the one a right-to-left layout opens from. */
const MIRRORED_DIRECTIONS = { bottom: "bottom", left: "right", right: "left", top: "top" } as const;

interface DrawerLayout {
  hasSnapPoints: boolean;
  /** Whether the drawer opens from the left or the right, and so has a width of its own. */
  isFromSide: boolean;
}

const DrawerLayoutContext = createContext<DrawerLayout>({ hasSnapPoints: false, isFromSide: false });

// ── Component: Drawer ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DrawerProps extends Omit<ComponentProps<typeof DrawerPrimitive.Root>, "fadeFromIndex" | "snapPoints"> {
  /**
   * The snap point the drawer is at, for an app that keeps the state itself.
   */
  activeSnapPoint?: number | string | null;
  /**
   * Whether the focus moves into the drawer as it opens. With `false` it stays on the trigger, and Tab goes through the
   * page behind.
   *
   * @defaultValue true
   */
  autoFocus?: boolean;
  /**
   * Where the drawer renders, the `body` when left out.
   */
  container?: HTMLElement | null;
  /**
   * The edge the drawer opens from. Under a `DirectionProvider` set to `rtl`, `left` and `right` swap.
   *
   * @defaultValue `"bottom"`
   */
  direction?: "bottom" | "left" | "right" | "top";
  /**
   * Despite its name, `true` turns on the lock that keeps iOS from scrolling the page behind.
   *
   * @defaultValue true
   */
  disablePreventScroll?: boolean;
  /**
   * Whether a drag, Escape or a click outside closes the drawer. With `false`, `DrawerClose` does not close it either, so
   * set `open` yourself.
   *
   * @defaultValue true
   */
  dismissible?: boolean;
  /**
   * The index of the snap point from which the page behind is dimmed, the last one when left out.
   */
  fadeFromIndex?: number;
  /**
   * Turns dragging off. Vaul would still take its own handle, which this drawer does not draw.
   *
   * @defaultValue false
   */
  handleOnly?: boolean;
  /**
   * Whether the drawer opens from inside another one, which then keeps the page behind locked in Safari.
   *
   * @defaultValue false
   */
  nested?: boolean;
  /**
   * Called as a drag, Escape, a click outside or `DrawerClose` closes the drawer, not when the app sets `open`.
   */
  onClose?: () => void;
  /**
   * Called while a drag moves the drawer towards its edge, with how much of the way is done, from `0` to `1`.
   */
  onDrag?: (event: PointerEvent<HTMLDivElement>, percentageDragged: number) => void;
  /**
   * Called with the new state when a person opens or closes the drawer, by a drag too, not when your app does.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * Called when a drag ends. The second value is `false` when the drag closes a drawer without snap points.
   */
  onRelease?: (event: PointerEvent<HTMLDivElement>, open: boolean) => void;
  /**
   * Whether the drawer is shown, for an app that keeps the state itself.
   */
  open?: boolean;
  /**
   * Whether Safari leaves the page where it is when its address changed while the drawer was open.
   *
   * @defaultValue false
   */
  preventScrollRestoration?: boolean;
  /**
   * Whether the drawer moves above the on-screen keyboard while a field in it has the focus. With `false` the browser
   * brings the field into view.
   *
   * @defaultValue true
   */
  repositionInputs?: boolean;
  /**
   * How long after a scroll inside the drawer a drag does not move it yet, in milliseconds.
   *
   * @defaultValue 100
   */
  scrollLockTimeout?: number;
  /**
   * Called with the snap point the drawer moves to, and with the first one again after it closes.
   */
  setActiveSnapPoint?: (snapPoint: number | string | null) => void;
  /**
   * Whether the element marked with `data-vaul-drawer-wrapper` scales back while the drawer is open.
   *
   * @defaultValue true
   */
  shouldScaleBackground?: boolean;
  /**
   * Where the drawer stops, the smallest first: a share of the screen such as `0.5`, or a size such as `"320px"`.
   */
  snapPoints?: Array<number | string>;
}

/**
 * A modal panel that slides in from an edge and can be dragged away.
 *
 * @remarks
 * Focus moves into the drawer as it opens, as a modal dialog's does. Where the first control is a field whose on-screen
 * keyboard would cover the drawer, prevent `onOpenAutoFocus` on `DrawerContent` and focus the content itself.
 *
 * @since 0.3.16-canary.0
 */
function Drawer({
  autoFocus = true,
  direction = "bottom",
  fadeFromIndex,
  shouldScaleBackground = true,
  snapPoints,
  ...props
}: DrawerProps): JSX.Element {
  const isRtl = useDirection() === "rtl";
  // Vaul takes the two as a pair only.
  const snapping = snapPoints ? { fadeFromIndex: fadeFromIndex ?? snapPoints.length - 1, snapPoints } : {};
  const hasSnapPoints = snapPoints !== undefined && snapPoints.length > 0;
  const isFromSide = direction === "left" || direction === "right";
  const layout = useMemo(() => ({ hasSnapPoints, isFromSide }), [hasSnapPoints, isFromSide]);

  return (
    <DrawerLayoutContext value={layout}>
      <DrawerPrimitive.Root
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- vaul's own option: a modal dialog moves focus inside as it opens
        autoFocus={autoFocus}
        data-slot="drawer"
        // Vaul slides and drags along physical sides, so a side drawer follows the reading direction only when mirrored.
        direction={isRtl ? MIRRORED_DIRECTIONS[direction] : direction}
        shouldScaleBackground={shouldScaleBackground}
        {...snapping}
        {...props}
      />
    </DrawerLayoutContext>
  );
}

// ── Component: DrawerTrigger ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DrawerTriggerProps = ComponentProps<typeof DrawerPrimitive.Trigger>;

/**
 * @since 0.3.16-canary.0
 */
function DrawerTrigger({ ...props }: DrawerTriggerProps): JSX.Element {
  return <DrawerPrimitive.Trigger {...behaviorSlot("drawer-trigger", props.asChild)} {...props} />;
}

// ── Component: DrawerContent ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DrawerContentProps extends ComponentProps<typeof DrawerPrimitive.Content> {
  /**
   * Called as the drawer closes, before the focus goes back to what opened it. Prevent it to move the focus somewhere
   * else.
   */
  onCloseAutoFocus?: ComponentProps<typeof DrawerPrimitive.Content>["onCloseAutoFocus"];
  /**
   * Called as the drawer opens, before the focus goes to its first control. Prevent it to move the focus somewhere else.
   */
  onOpenAutoFocus?: ComponentProps<typeof DrawerPrimitive.Content>["onOpenAutoFocus"];
}

/**
 * @since 0.3.16-canary.0
 */
function DrawerContent({ children, className, ...props }: DrawerContentProps): JSX.Element {
  const { hasSnapPoints, isFromSide } = use(DrawerLayoutContext);

  return (
    <AfterMount>
      <DrawerPrimitive.Portal data-slot="drawer-portal">
        <DrawerPrimitive.Overlay
          className={
            "fixed inset-0 z-50 bg-black/10 ease-gentle supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:animation-duration-panel-in data-open:fade-in-0 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-panel-out data-closed:fade-out-0"
          }
          data-slot="drawer-overlay"
        />
        <DrawerPrimitive.Content
          className={cn(
            "group/drawer-content fixed z-50 flex h-auto flex-col bg-popover text-sm text-popover-foreground data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:rounded-t-xl data-[vaul-drawer-direction=bottom]:border-t data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:rounded-r-xl data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:rounded-l-xl data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:rounded-b-xl data-[vaul-drawer-direction=top]:border-b",
            // A variant of the direction would win over a size from the app, whatever the order.
            isFromSide ? "w-3/4 sm:max-w-sm" : "max-h-[80vh]",
            // Vaul slides a drawer with snap points off the screen by a share of the window, so the drawer is as large as the
            // window, and a clear border over the hidden share keeps its parts in the one that shows.
            hasSnapPoints &&
              "data-[vaul-drawer-direction=bottom]:h-full data-[vaul-drawer-direction=bottom]:max-h-none data-[vaul-drawer-direction=bottom]:border-b-(length:--snap-point-height) data-[vaul-drawer-direction=bottom]:border-b-transparent data-[vaul-drawer-direction=left]:w-full data-[vaul-drawer-direction=left]:max-w-none data-[vaul-drawer-direction=left]:border-l-[calc(var(--snap-point-height)*-1)] data-[vaul-drawer-direction=left]:border-l-transparent data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:max-w-none data-[vaul-drawer-direction=right]:border-r-(length:--snap-point-height) data-[vaul-drawer-direction=right]:border-r-transparent data-[vaul-drawer-direction=top]:h-full data-[vaul-drawer-direction=top]:max-h-none data-[vaul-drawer-direction=top]:border-t-[calc(var(--snap-point-height)*-1)] data-[vaul-drawer-direction=top]:border-t-transparent",
            className,
          )}
          data-slot="drawer-content"
          {...withFocusReturn(props)}
        >
          <div className="mx-auto mt-4 hidden h-1 w-25 shrink-0 rounded-full bg-muted group-data-[vaul-drawer-direction=bottom]/drawer-content:block" />
          {children}
        </DrawerPrimitive.Content>
      </DrawerPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: DrawerHeader ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DrawerHeaderProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function DrawerHeader({ className, ...props }: DrawerHeaderProps): JSX.Element {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-0.5 p-4 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center group-data-[vaul-drawer-direction=top]/drawer-content:text-center md:gap-0.5 md:text-start",
        className,
      )}
      data-slot="drawer-header"
      {...props}
    />
  );
}

// ── Component: DrawerBody ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.19.0
 */
type DrawerBodyProps = ComponentProps<"div">;

/**
 * Keeps the drawer still under a finger that has text left to scroll on its way to the edge the drawer closes into.
 *
 * @remarks
 * Vaul sees to it only for a drawer from the bottom that is open to its full height.
 */
function holdDrawerWhileScrolling({ currentTarget: body }: PointerEvent<HTMLElement>): void {
  const isIn = (direction: "bottom" | "top"): boolean =>
    body.closest(`[data-vaul-drawer-direction=${direction}]`) !== null;
  const above = body.scrollTop;
  const below = body.scrollHeight - body.clientHeight - above;

  body.toggleAttribute("data-vaul-no-drag", (isIn("bottom") && above > 1) || (isIn("top") && below > 1));
}

/**
 * The part of a drawer that scrolls, so that the header and the footer stay in view beside long content.
 *
 * @since 0.19.0
 */
function DrawerBody({ className, onPointerDown, ref, ...props }: DrawerBodyProps): JSX.Element {
  const tabStop = useScrollTabStop(ref);

  return (
    <div
      className={cn(
        "-my-1 min-h-0 flex-1 overflow-y-auto px-4 py-1 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
        className,
      )}
      data-slot="drawer-body"
      onPointerDown={composeEventHandlers(onPointerDown, holdDrawerWhileScrolling)}
      {...tabStop}
      {...props}
    />
  );
}

// ── Component: DrawerFooter ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DrawerFooterProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function DrawerFooter({ className, ...props }: DrawerFooterProps): JSX.Element {
  return (
    <div className={cn("mt-auto flex shrink-0 flex-col gap-2 p-4", className)} data-slot="drawer-footer" {...props} />
  );
}

// ── Component: DrawerTitle ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DrawerTitleProps = ComponentProps<typeof DrawerPrimitive.Title>;

/**
 * @since 0.3.16-canary.0
 */
function DrawerTitle({ className, ...props }: DrawerTitleProps): JSX.Element {
  return (
    <DrawerPrimitive.Title
      className={cn("font-heading text-base font-medium text-foreground", className)}
      data-slot="drawer-title"
      {...props}
    />
  );
}

// ── Component: DrawerDescription ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DrawerDescriptionProps = ComponentProps<typeof DrawerPrimitive.Description>;

/**
 * @since 0.3.16-canary.0
 */
function DrawerDescription({ className, ...props }: DrawerDescriptionProps): JSX.Element {
  return (
    <DrawerPrimitive.Description
      className={cn("text-sm text-muted-foreground", className)}
      data-slot="drawer-description"
      {...props}
    />
  );
}

// ── Component: DrawerClose ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DrawerCloseProps extends ComponentProps<typeof DrawerPrimitive.Close> {
  /**
   * The size of the button, as on `Button`.
   *
   * @defaultValue `"default"`
   */
  size?: VariantProps<typeof buttonVariants>["size"];
  /**
   * How much the button stands out, as on `Button`.
   *
   * @defaultValue `"default"`
   */
  variant?: VariantProps<typeof buttonVariants>["variant"];
}

/**
 * @since 0.3.16-canary.0
 */
function DrawerClose({ className, size, variant, ...props }: DrawerCloseProps): JSX.Element {
  return (
    <DrawerPrimitive.Close
      className={buttonVariants({ className, size, variant })}
      data-slot="drawer-close"
      {...props}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
};
export type {
  DrawerBodyProps,
  DrawerCloseProps,
  DrawerContentProps,
  DrawerDescriptionProps,
  DrawerFooterProps,
  DrawerHeaderProps,
  DrawerProps,
  DrawerTitleProps,
  DrawerTriggerProps,
};
