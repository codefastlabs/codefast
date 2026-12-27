import { composeEventHandlers, useComposedRefs } from "radix-ui/internal";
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
  /** Whether the drawer makes room for the on-screen keyboard. */
  isAboveKeyboard: boolean;
  /** Whether the drawer opens from the left or the right, and so has a width of its own. */
  isFromSide: boolean;
}

const DrawerLayoutContext = createContext<DrawerLayout>({
  hasSnapPoints: false,
  isAboveKeyboard: true,
  isFromSide: false,
});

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
   * Whether the drawer stands above the on-screen keyboard, with a shorter body. With `false` this is left to the browser.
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
 * Focus moves into the drawer as it opens, as a modal dialog's does, and the on-screen keyboard comes up when the first
 * control is a field. To keep it down, prevent `onOpenAutoFocus` on `DrawerContent` and focus the content itself.
 *
 * @since 0.3.16-canary.0
 */
function Drawer({
  autoFocus = true,
  direction = "bottom",
  fadeFromIndex,
  repositionInputs = true,
  shouldScaleBackground = true,
  snapPoints,
  ...props
}: DrawerProps): JSX.Element {
  const isRtl = useDirection() === "rtl";
  // Vaul takes the two as a pair only.
  const snapping = snapPoints ? { fadeFromIndex: fadeFromIndex ?? snapPoints.length - 1, snapPoints } : {};
  const hasSnapPoints = snapPoints !== undefined && snapPoints.length > 0;
  const isFromSide = direction === "left" || direction === "right";
  const layout = useMemo(
    () => ({ hasSnapPoints, isAboveKeyboard: repositionInputs, isFromSide }),
    [hasSnapPoints, isFromSide, repositionInputs],
  );

  return (
    <DrawerLayoutContext value={layout}>
      <DrawerPrimitive.Root
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- vaul's own option: a modal dialog moves focus inside as it opens
        autoFocus={autoFocus}
        data-slot="drawer"
        // Vaul slides and drags along physical sides, so a side drawer follows the reading direction only when mirrored.
        direction={isRtl ? MIRRORED_DIRECTIONS[direction] : direction}
        repositionInputs={repositionInputs}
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

/** The least that counts as an on-screen keyboard, in pixels: a scrollbar of the page makes the view smaller too. */
const MIN_KEYBOARD_HEIGHT = 40;

/**
 * Writes how much of the window the on-screen keyboard covers to `--keyboard-height`, from which the drawer takes its
 * place and its size.
 *
 * @remarks
 * Vaul sets both too, but measures them while the drawer is still on its way in, and only as the keyboard comes up.
 */
function trackKeyboard(drawer: HTMLElement | null): (() => void) | undefined {
  const view = drawer?.ownerDocument.defaultView;
  const viewport = view?.visualViewport;

  // jsdom, where an app tests its drawers, has none.
  if (!drawer || !viewport) {
    return undefined;
  }

  const page = drawer.ownerDocument;
  let lastHeight = 0;

  const makeRoom = (): void => {
    // Zooming in makes the viewport smaller too, and `innerHeight` with it on iOS.
    const windowHeight = Math.max(view.innerHeight, page.documentElement.clientHeight);
    const coveredHeight = Math.round(windowHeight - viewport.height * viewport.scale);
    const height = coveredHeight < MIN_KEYBOARD_HEIGHT ? 0 : coveredHeight;

    if (height === lastHeight) {
      return;
    }

    lastHeight = height;
    drawer.style.setProperty("--keyboard-height", `${height}px`);

    // At once, since the browser is about to look for the field with the focus.
    for (const animation of drawer.getAnimations()) {
      if ("transitionProperty" in animation && animation.transitionProperty === "translate") {
        animation.finish();
      }
    }

    if (drawer.contains(page.activeElement)) {
      page.activeElement?.scrollIntoView({ block: "nearest" });
    }
  };

  makeRoom();
  viewport.addEventListener("resize", makeRoom);

  return () => {
    viewport.removeEventListener("resize", makeRoom);
  };
}

/**
 * @since 0.3.16-canary.0
 */
function DrawerContent({ children, className, ref, ...props }: DrawerContentProps): JSX.Element {
  const { hasSnapPoints, isAboveKeyboard, isFromSide } = use(DrawerLayoutContext);
  const contentRef = useComposedRefs(ref, isAboveKeyboard ? trackKeyboard : null);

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
          ref={contentRef}
          className={cn(
            "group/drawer-content fixed z-50 flex h-auto flex-col bg-popover text-sm text-popover-foreground data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-[var(--keyboard-height,0px)] data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:rounded-t-xl data-[vaul-drawer-direction=bottom]:border-t data-[vaul-drawer-direction=left]:top-0 data-[vaul-drawer-direction=left]:bottom-[var(--keyboard-height,0px)] data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:rounded-r-xl data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=right]:top-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:bottom-[var(--keyboard-height,0px)] data-[vaul-drawer-direction=right]:rounded-l-xl data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:rounded-b-xl data-[vaul-drawer-direction=top]:border-b",
            // A variant of the direction would win over a size from the app, whatever the order.
            isFromSide ? "w-3/4 sm:max-w-sm" : "max-h-[min(80vh,100%-var(--keyboard-height,0px))]",
            // Vaul slides a drawer with snap points off the screen by a share of the window, so the drawer is as large as the
            // window, and a clear border over the hidden share keeps its parts in the one that shows.
            hasSnapPoints &&
              "data-[vaul-drawer-direction=bottom]:top-0 data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:h-full data-[vaul-drawer-direction=bottom]:max-h-full data-[vaul-drawer-direction=bottom]:min-h-full data-[vaul-drawer-direction=bottom]:-translate-y-[min(var(--snap-point-height),var(--keyboard-height,0px))] data-[vaul-drawer-direction=bottom]:border-b-[max(var(--snap-point-height),var(--keyboard-height,0px))] data-[vaul-drawer-direction=bottom]:border-b-transparent data-[vaul-drawer-direction=bottom]:[transition-property:transform,translate]! data-[vaul-drawer-direction=left]:w-full data-[vaul-drawer-direction=left]:max-w-none data-[vaul-drawer-direction=left]:border-l-[calc(var(--snap-point-height)*-1)] data-[vaul-drawer-direction=left]:border-l-transparent data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:max-w-none data-[vaul-drawer-direction=right]:border-r-(length:--snap-point-height) data-[vaul-drawer-direction=right]:border-r-transparent data-[vaul-drawer-direction=top]:h-full data-[vaul-drawer-direction=top]:max-h-[calc(100%-max(0px,var(--keyboard-height,0px)+var(--snap-point-height)))] data-[vaul-drawer-direction=top]:border-t-[calc(var(--snap-point-height)*-1)] data-[vaul-drawer-direction=top]:border-t-transparent",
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
