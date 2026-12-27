import { PanelLeftIcon } from "lucide-react";
import { composeEventHandlers, Context, useComposedRefs, useControllableState } from "radix-ui/internal";
import * as Slot from "radix-ui/slot";
import type { ComponentProps, CSSProperties, Dispatch, JSX, SetStateAction } from "react";
import { useCallback, useEffect, useEffectEvent, useId, useRef, useState } from "react";

import { Button } from "#components/button";
import { Input } from "#components/input";
import { Separator } from "#components/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "#components/sheet";
import { Skeleton } from "#components/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "#components/tooltip";
import { useMediaQuery } from "#hooks/use-media-query";
import { useScrollTabStop } from "#hooks/use-scroll-tab-stop";
import { isFocusable } from "#lib/focusable";
import { cn } from "#lib/utils";
import type { SidebarMenuButtonVariants } from "#variants/sidebar";
import { sidebarMenuButtonVariants } from "#variants/sidebar";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_MOBILE = "18rem";
const SIDEBAR_WIDTH_ICON = "3.0625rem";
const SIDEBAR_SHORTCUT_KEY = "b";
// The preset's `--breakpoint-sidebar` default, for a page that has not loaded the preset.
const SIDEBAR_BREAKPOINT_FALLBACK = "48rem";

interface SidebarContextValue {
  isMobile: boolean;
  open: boolean;
  openMobile: boolean;
  setOpen: (open: boolean) => void;
  setOpenMobile: Dispatch<SetStateAction<boolean>>;
  state: "collapsed" | "expanded";
  toggleSidebar: () => void;
}

// ── Context: SidebarProvider ─────────────────────────────────────────────────────────────────────────────────────────

const SIDEBAR_PROVIDER_NAME = "SidebarProvider";

// `useSidebar` writes this hook's type out, so that the emitted declaration does not name one from Radix's internals.
const [SidebarContextProvider, useSidebarContext] = Context.createContext<SidebarContextValue>(SIDEBAR_PROVIDER_NAME);

/**
 * Reads the state of the sidebar, and the functions that change it, from the `SidebarProvider` above.
 *
 * @param consumerName - The name of the calling component, for the error thrown when there is no provider.
 * @returns Whether the docked sidebar is open (`open`, or `state` as a word), whether the sheet is (`openMobile`), which
 * of the two is in use (`isMobile`), and what changes them: `setOpen`, `setOpenMobile` and `toggleSidebar`.
 *
 * @since 0.5.0-canary.6
 */
const useSidebar: (consumerName: string) => SidebarContextValue = useSidebarContext;

// ── Component: SidebarProvider ───────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SidebarProviderProps extends ComponentProps<"div"> {
  /**
   * Whether the docked sidebar starts open, when `open` does not decide it.
   *
   * @defaultValue true
   */
  defaultOpen?: boolean;
  /**
   * Called with the new state when the docked sidebar is toggled.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * Whether the docked sidebar is open, for an app that keeps the state itself.
   */
  open?: boolean;
  /**
   * The key that toggles the sidebar together with ⌘ or Ctrl, or `false` for no shortcut.
   *
   * @defaultValue `"b"`
   */
  shortcutKey?: string | false | undefined;
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarProvider({
  children,
  className,
  defaultOpen = true,
  onOpenChange,
  open: openProperty,
  ref,
  shortcutKey = SIDEBAR_SHORTCUT_KEY,
  style,
  ...props
}: SidebarProviderProps): JSX.Element {
  const isMobile = useIsBelowSidebarBreakpoint();
  const [openMobile, setOpenMobile] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const composedRef = useComposedRefs(ref, wrapperRef);

  const [open, setOpenState] = useControllableState<boolean>({
    caller: SIDEBAR_PROVIDER_NAME,
    defaultProp: defaultOpen,
    prop: openProperty,
    ...(onOpenChange === undefined ? {} : { onChange: onOpenChange }),
  });
  const setOpen = useCallback(
    (value: ((value: boolean) => boolean) | boolean) => {
      const openState = typeof value === "function" ? value(open) : value;

      setOpenState(openState);
      document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState.toString()}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE.toString()}`;
    },
    [open, setOpenState],
  );

  // Helper to toggle the sidebar.
  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      setOpenMobile((currentValue) => !currentValue);
    } else {
      setOpen((currentValue) => !currentValue);
    }
  }, [isMobile, setOpen]);

  // Reads the latest state through an Effect Event, so the listener stays registered across toggles and, with several
  // providers mounted, the first one keeps the key while the rest see it already handled.
  const onShortcutKeyDown = useEffectEvent((event: KeyboardEvent): void => {
    if (shortcutKey !== false && isSidebarShortcut(event, shortcutKey)) {
      event.preventDefault();
      toggleSidebar();
    }
  });

  // Adds a keyboard shortcut to toggle the sidebar.
  useEffect(() => {
    const view = wrapperRef.current?.ownerDocument.defaultView;

    if (shortcutKey === false || !view) {
      return;
    }

    view.addEventListener("keydown", onShortcutKeyDown);

    return (): void => {
      view.removeEventListener("keydown", onShortcutKeyDown);
    };
  }, [shortcutKey]);

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed";

  return (
    <SidebarContextProvider
      isMobile={isMobile}
      open={open}
      openMobile={openMobile}
      setOpen={setOpen}
      setOpenMobile={setOpenMobile}
      state={state}
      toggleSidebar={toggleSidebar}
    >
      <TooltipProvider delayDuration={0}>
        <div
          ref={composedRef}
          className={cn(
            "group/sidebar-wrapper flex min-h-svh w-full has-[[data-slot=sidebar][data-variant=inset]]:bg-sidebar",
            className,
          )}
          data-slot="sidebar-wrapper"
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH,
              "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
              ...style,
            } as CSSProperties
          }
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContextProvider>
  );
}

// ── Component: Sidebar ───────────────────────────────────────────────────────────────────────────────────────────────

const SIDEBAR_NAME = "Sidebar";

/**
 * @since 0.3.16-canary.0
 */
interface SidebarProps extends ComponentProps<"div"> {
  /**
   * What collapsing does: `offcanvas` slides the sidebar out of view and `icon` narrows it to its icons. `none` keeps
   * it open in the page flow, on narrow screens too.
   *
   * @defaultValue `"offcanvas"`
   */
  collapsible?: "icon" | "none" | "offcanvas";
  /**
   * The accessible name of the sheet the sidebar opens as on narrow screens.
   *
   * @defaultValue `"Sidebar"`
   */
  mobileTitle?: string | undefined;
  /**
   * The edge the sidebar sits on in a left-to-right layout; right to left mirrors it.
   *
   * @defaultValue `"left"`
   */
  side?: "left" | "right";
  /**
   * How the docked sidebar is drawn: against the edge as `sidebar`, as a `floating` card, or `inset`, with the page in
   * a rounded `SidebarInset` beside it.
   *
   * @defaultValue `"sidebar"`
   */
  variant?: "floating" | "inset" | "sidebar";
}

/**
 * @since 0.3.16-canary.0
 */
function Sidebar({
  children,
  className,
  collapsible = "offcanvas",
  mobileTitle = "Sidebar",
  side = "left",
  style,
  variant = "sidebar",
  ...props
}: SidebarProps): JSX.Element {
  const { isMobile, openMobile, setOpenMobile, state } = useSidebar(SIDEBAR_NAME);

  if (collapsible === "none") {
    return (
      <div
        className={cn("flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground", className)}
        data-slot="sidebar"
        style={style}
        {...props}
      >
        {children}
      </div>
    );
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent
          aria-describedby={undefined}
          className="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden"
          data-mobile="true"
          data-sidebar="sidebar"
          data-slot="sidebar"
          side={side}
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
              ...style,
            } as CSSProperties
          }
          {...props}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{mobileTitle}</SheetTitle>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div
      className="group peer hidden text-sidebar-foreground sidebar:block"
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-side={side}
      data-slot="sidebar"
      data-state={state}
      data-variant={variant}
    >
      {/* This is what handles the sidebar gap on desktop */}
      <div
        className={cn(
          "relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-gentle group-data-[collapsible=offcanvas]:w-0 group-data-side-right:rotate-180",
          variant === "floating" || variant === "inset"
            ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)",
        )}
        data-slot="sidebar-gap"
      />
      <div
        className={cn(
          "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-gentle sidebar:flex data-side-right:inset-e-0 data-side-right:group-data-[collapsible=offcanvas]:-inset-e-(--sidebar-width) data-side-left:inset-s-0 data-side-left:group-data-[collapsible=offcanvas]:-inset-s-(--sidebar-width)",
          variant === "floating" || variant === "inset"
            ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-side-right:border-s group-data-side-left:border-e",
          className,
        )}
        data-side={side}
        data-slot="sidebar-container"
        style={style}
        {...props}
      >
        {/* Out of view, its buttons leave the Tab order once it has slid out. The rail that opens it again stays. */}
        <div
          className="flex size-full flex-col bg-sidebar transition-[visibility] duration-200 ease-gentle group-data-[collapsible=offcanvas]:invisible group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1 group-data-[variant=floating]:ring-sidebar-border"
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

// ── Component: SidebarTrigger ────────────────────────────────────────────────────────────────────────────────────────

const SIDEBAR_TRIGGER_NAME = "SidebarTrigger";

/**
 * @since 0.3.16-canary.0
 */
interface SidebarTriggerProps extends Omit<ComponentProps<typeof Button>, "asChild" | "children"> {
  /**
   * The size of the button, one of those `Button` has.
   *
   * @defaultValue `"icon-sm"`
   */
  size?: ComponentProps<typeof Button>["size"];
  /**
   * The style of the button, one of those `Button` has.
   *
   * @defaultValue `"ghost"`
   */
  variant?: ComponentProps<typeof Button>["variant"];
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarTrigger({ onClick, ...props }: SidebarTriggerProps): JSX.Element {
  const { isMobile, toggleSidebar } = useSidebar(SIDEBAR_TRIGGER_NAME);

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      size="icon-sm"
      variant="ghost"
      onClick={composeEventHandlers(onClick, (event) => {
        // Safari does not focus a clicked button, and the sheet gives the focus back to what had it.
        if (isMobile) {
          event.currentTarget.focus();
        }

        toggleSidebar();
      })}
      {...props}
    >
      <PanelLeftIcon className="rtl:rotate-180" />
      <span className="sr-only">Toggle Sidebar</span>
    </Button>
  );
}

// ── Component: SidebarRail ───────────────────────────────────────────────────────────────────────────────────────────

const SIDEBAR_RAIL_NAME = "SidebarRail";

/**
 * @since 0.3.16-canary.0
 */
type SidebarRailProps = ComponentProps<"button">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarRail({ className, onClick, ...props }: SidebarRailProps): JSX.Element {
  const { toggleSidebar } = useSidebar(SIDEBAR_RAIL_NAME);

  return (
    <button
      className={cn(
        "absolute inset-y-0 z-20 hidden w-4 transition-all ease-gentle group-data-[collapsible=offcanvas]:visible group-data-[collapsible=offcanvas]:translate-x-0 group-data-side-right:inset-s-0 group-data-side-left:-inset-e-4 after:absolute after:inset-y-0 after:inset-s-1/2 after:w-0.5 group-data-[collapsible=offcanvas]:after:start-full hover:group-data-[collapsible=offcanvas]:bg-sidebar hover:after:bg-sidebar-border in-data-side-right:cursor-e-resize in-data-side-left:cursor-w-resize sidebar:flex ltr:-translate-x-1/2 rtl:translate-x-1/2 rtl:group-data-[collapsible=offcanvas]:translate-x-0 rtl:in-data-side-right:cursor-w-resize rtl:in-data-side-left:cursor-e-resize [[data-side=left][data-collapsible=offcanvas]_&]:-inset-e-2 [[data-side=left][data-state=collapsed]_&]:cursor-e-resize rtl:[[data-side=left][data-state=collapsed]_&]:cursor-w-resize [[data-side=right][data-collapsible=offcanvas]_&]:-inset-s-2 [[data-side=right][data-state=collapsed]_&]:cursor-w-resize rtl:[[data-side=right][data-state=collapsed]_&]:cursor-e-resize",
        className,
      )}
      data-sidebar="rail"
      data-slot="sidebar-rail"
      title="Toggle Sidebar"
      type="button"
      onClick={composeEventHandlers(onClick, toggleSidebar)}
      {...props}
    />
  );
}

// ── Component: SidebarInset ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SidebarInsetProps extends ComponentProps<"main"> {
  /**
   * Renders the child element in place of the `main`, for a layout that already has one.
   *
   * @defaultValue false
   */
  asChild?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarInset({ asChild = false, className, ...props }: SidebarInsetProps): JSX.Element {
  const Component = asChild ? Slot.Root : "main";

  return (
    <Component
      className={cn(
        "relative flex w-full flex-1 flex-col bg-background sidebar:peer-data-[variant=inset]:m-2 sidebar:peer-data-[variant=inset]:ms-0 sidebar:peer-data-[variant=inset]:rounded-xl sidebar:peer-data-[variant=inset]:shadow-sm sidebar:peer-data-[variant=inset]:peer-data-collapsed:ms-2",
        // `peer` sees only a sidebar before the page; one after it, as on the right, takes the same shape mirrored.
        "sidebar:has-[~[data-slot=sidebar][data-variant=inset]]:m-2 sidebar:has-[~[data-slot=sidebar][data-variant=inset]]:me-0 sidebar:has-[~[data-slot=sidebar][data-variant=inset]]:rounded-xl sidebar:has-[~[data-slot=sidebar][data-variant=inset]]:shadow-sm sidebar:has-[~[data-slot=sidebar][data-variant=inset][data-state=collapsed]]:me-2",
        "sidebar:peer-data-[variant=inset]:peer-data-[state=expanded]:has-[~[data-slot=sidebar][data-variant=inset]]:ms-0",
        className,
      )}
      data-slot="sidebar-inset"
      {...props}
    />
  );
}

// ── Component: SidebarInput ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarInputProps = ComponentProps<typeof Input>;

/**
 * @since 0.3.16-canary.0
 */
function SidebarInput({ className, ...props }: SidebarInputProps): JSX.Element {
  return (
    <Input
      className={cn("h-8 w-full bg-background shadow-none", className)}
      data-sidebar="input"
      data-slot="sidebar-input"
      {...props}
    />
  );
}

// ── Component: SidebarHeader ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarHeaderProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarHeader({ className, ...props }: SidebarHeaderProps): JSX.Element {
  return (
    <div
      className={cn("flex flex-col gap-2 p-2", className)}
      data-sidebar="header"
      data-slot="sidebar-header"
      {...props}
    />
  );
}

// ── Component: SidebarFooter ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarFooterProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarFooter({ className, ...props }: SidebarFooterProps): JSX.Element {
  return (
    <div
      className={cn("flex flex-col gap-2 p-2", className)}
      data-sidebar="footer"
      data-slot="sidebar-footer"
      {...props}
    />
  );
}

// ── Component: SidebarSeparator ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarSeparatorProps = ComponentProps<typeof Separator>;

/**
 * @since 0.3.16-canary.0
 */
function SidebarSeparator({ className, ...props }: SidebarSeparatorProps): JSX.Element {
  return (
    <Separator
      className={cn("mx-2 bg-sidebar-border data-horizontal:w-auto", className)}
      data-sidebar="separator"
      data-slot="sidebar-separator"
      {...props}
    />
  );
}

// ── Component: SidebarContent ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarContentProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarContent({ className, ref, ...props }: SidebarContentProps): JSX.Element {
  const tabStop = useScrollTabStop(ref);

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 scrollbar-none flex-col gap-0 overflow-auto outline-none group-data-[collapsible=icon]:overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring focus-visible:outline-solid",
        className,
      )}
      data-sidebar="content"
      data-slot="sidebar-content"
      {...tabStop}
      {...props}
    />
  );
}

// ── Component: SidebarGroup ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarGroupProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarGroup({ className, ...props }: SidebarGroupProps): JSX.Element {
  return (
    <div
      className={cn("relative flex w-full min-w-0 flex-col p-2", className)}
      data-sidebar="group"
      data-slot="sidebar-group"
      {...props}
    />
  );
}

// ── Component: SidebarGroupLabel ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SidebarGroupLabelProps extends ComponentProps<"div"> {
  /**
   * Renders the child element in place of the `div`, such as a heading.
   *
   * @defaultValue false
   */
  asChild?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarGroupLabel({ asChild = false, className, ...props }: SidebarGroupLabelProps): JSX.Element {
  const Component = asChild ? Slot.Root : "div";

  return (
    <Component
      className={cn(
        "flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 transition-[margin,opacity] duration-200 ease-gentle outline-none group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring focus-visible:outline-solid [&>svg]:size-4 [&>svg]:shrink-0",
        className,
      )}
      data-sidebar="group-label"
      data-slot="sidebar-group-label"
      {...props}
    />
  );
}

// ── Component: SidebarGroupAction ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SidebarGroupActionProps extends ComponentProps<"button"> {
  /**
   * Renders the child element in place of the `button`, such as a link.
   *
   * @defaultValue false
   */
  asChild?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarGroupAction({ asChild = false, className, ...props }: SidebarGroupActionProps): JSX.Element {
  const Component = asChild ? Slot.Root : "button";

  return (
    <Component
      className={cn(
        "absolute inset-e-2.5 top-3 flex aspect-square w-6 items-center justify-center rounded-md p-0 text-sidebar-foreground transition-transform outline-none group-data-[collapsible=icon]:hidden after:absolute after:-inset-1.5 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring focus-visible:outline-solid sidebar:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
        className,
      )}
      data-sidebar="group-action"
      data-slot="sidebar-group-action"
      {...props}
    />
  );
}

// ── Component: SidebarGroupContent ───────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarGroupContentProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarGroupContent({ className, ...props }: SidebarGroupContentProps): JSX.Element {
  return (
    <div
      className={cn("w-full text-sm", className)}
      data-sidebar="group-content"
      data-slot="sidebar-group-content"
      {...props}
    />
  );
}

// ── Component: SidebarMenu ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarMenuProps = ComponentProps<"ul">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenu({ className, ...props }: SidebarMenuProps): JSX.Element {
  return (
    <ul
      className={cn("flex w-full min-w-0 flex-col gap-0", className)}
      data-sidebar="menu"
      data-slot="sidebar-menu"
      {...props}
    />
  );
}

// ── Component: SidebarMenuItem ───────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarMenuItemProps = ComponentProps<"li">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenuItem({ className, ...props }: SidebarMenuItemProps): JSX.Element {
  return (
    <li
      className={cn("group/menu-item relative", className)}
      data-sidebar="menu-item"
      data-slot="sidebar-menu-item"
      {...props}
    />
  );
}

// ── Component: SidebarMenuButton ─────────────────────────────────────────────────────────────────────────────────────

const SIDEBAR_MENU_BUTTON_NAME = "SidebarMenuButton";

/**
 * @since 0.3.16-canary.0
 */
interface SidebarMenuButtonProps extends ComponentProps<"button">, SidebarMenuButtonVariants {
  /**
   * Renders the child element in place of the `button`, such as a router's link.
   *
   * @defaultValue false
   */
  asChild?: boolean;
  /**
   * Marks the button as the current page's, in style only: a link still needs its own `aria-current`.
   *
   * @defaultValue false
   */
  isActive?: boolean;
  /**
   * The label shown beside the button while the docked sidebar is collapsed, or the props of a `TooltipContent`.
   */
  tooltip?: ComponentProps<typeof TooltipContent> | string;
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenuButton({
  asChild = false,
  className,
  isActive = false,
  size = "default",
  tooltip,
  variant = "default",
  ...props
}: SidebarMenuButtonProps): JSX.Element {
  const Component = asChild ? Slot.Root : "button";
  const { isMobile, state } = useSidebar(SIDEBAR_MENU_BUTTON_NAME);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  const button = (
    <Component
      className={sidebarMenuButtonVariants({ size, variant, className })}
      data-active={isActive}
      data-sidebar="menu-button"
      data-size={size}
      data-slot="sidebar-menu-button"
      {...props}
    />
  );

  if (!tooltip) {
    return button;
  }

  const { hidden: isTooltipHidden = state !== "collapsed" || isMobile, ...tooltipProps } =
    typeof tooltip === "string" ? { children: tooltip } : tooltip;

  // An open tooltip takes the next Escape even while hidden, so a hidden one stays closed.
  if (isTooltipHidden && isTooltipOpen) {
    setIsTooltipOpen(false);
  }

  return (
    <Tooltip
      open={isTooltipOpen}
      onOpenChange={(isOpen) => {
        setIsTooltipOpen(isOpen && !isTooltipHidden);
      }}
    >
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent align="center" side="right" {...tooltipProps} />
    </Tooltip>
  );
}

// ── Component: SidebarMenuAction ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SidebarMenuActionProps extends ComponentProps<"button"> {
  /**
   * Renders the child element in place of the `button`, such as a link.
   *
   * @defaultValue false
   */
  asChild?: boolean;
  /**
   * Hides the action on wide screens until its item is hovered or focused, or the menu it opens is open.
   *
   * @defaultValue false
   */
  showOnHover?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenuAction({
  asChild = false,
  className,
  showOnHover = false,
  ...props
}: SidebarMenuActionProps): JSX.Element {
  const Component = asChild ? Slot.Root : "button";

  return (
    <Component
      className={cn(
        "absolute inset-e-0.5 top-1 flex aspect-square w-6 items-center justify-center rounded-md p-0 text-sidebar-foreground transition-transform outline-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1 peer-data-[size=lg]/menu-button:top-3 peer-data-[size=sm]/menu-button:top-0.5 after:absolute after:-inset-1.5 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring focus-visible:outline-solid sidebar:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
        showOnHover &&
          "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 sidebar:opacity-0",
        className,
      )}
      data-sidebar="menu-action"
      data-slot="sidebar-menu-action"
      {...props}
    />
  );
}

// ── Component: SidebarMenuBadge ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarMenuBadgeProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenuBadge({ className, ...props }: SidebarMenuBadgeProps): JSX.Element {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-e-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-3.5 peer-data-[size=sm]/menu-button:top-1 peer-data-active/menu-button:text-sidebar-accent-foreground",
        className,
      )}
      data-sidebar="menu-badge"
      data-slot="sidebar-menu-badge"
      {...props}
    />
  );
}

// ── Component: SidebarMenuSkeleton ───────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SidebarMenuSkeletonProps extends ComponentProps<"div"> {
  /**
   * Draws a placeholder for the icon before the one for the text.
   *
   * @defaultValue false
   */
  showIcon?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenuSkeleton({ className, showIcon = false, ...props }: SidebarMenuSkeletonProps): JSX.Element {
  // Varied width in 50–90%, derived from a stable useId so it matches across SSR and client (no hydration mismatch).
  const id = useId();
  let sum = 0;

  for (const char of id) {
    sum += char.codePointAt(0) ?? 0;
  }

  const width = `${String((sum % 41) + 50)}%`;

  return (
    <div
      className={cn("flex h-8 items-center gap-2 rounded-md px-2", className)}
      data-sidebar="menu-skeleton"
      data-slot="sidebar-menu-skeleton"
      {...props}
    >
      {/* The muted fill of `Skeleton` is close to the sidebar's own in light mode. */}
      {showIcon ? (
        <Skeleton
          className="size-4 rounded-md from-sidebar-border to-sidebar-border"
          data-sidebar="menu-skeleton-icon"
        />
      ) : null}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1 from-sidebar-border to-sidebar-border"
        data-sidebar="menu-skeleton-text"
        style={
          {
            "--skeleton-width": width,
          } as CSSProperties
        }
      />
    </div>
  );
}

// ── Component: SidebarMenuSub ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarMenuSubProps = ComponentProps<"ul">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenuSub({ className, ...props }: SidebarMenuSubProps): JSX.Element {
  return (
    <ul
      className={cn(
        "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-s border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden rtl:-translate-x-px",
        className,
      )}
      data-sidebar="menu-sub"
      data-slot="sidebar-menu-sub"
      {...props}
    />
  );
}

// ── Component: SidebarMenuSubItem ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SidebarMenuSubItemProps = ComponentProps<"li">;

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenuSubItem({ className, ...props }: SidebarMenuSubItemProps): JSX.Element {
  return (
    <li
      className={cn("group/menu-sub-item relative", className)}
      data-sidebar="menu-sub-item"
      data-slot="sidebar-menu-sub-item"
      {...props}
    />
  );
}

// ── Component: SidebarMenuSubButton ──────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SidebarMenuSubButtonProps extends ComponentProps<"a"> {
  /**
   * Renders the child element in place of the `a`, such as a router's link.
   *
   * @defaultValue false
   */
  asChild?: boolean;
  /**
   * Marks the link as the current page's, in style only: it still needs its own `aria-current`.
   *
   * @defaultValue false
   */
  isActive?: boolean;
  /**
   * How large the text is.
   *
   * @defaultValue `"md"`
   */
  size?: "md" | "sm";
}

/**
 * @since 0.3.16-canary.0
 */
function SidebarMenuSubButton({
  asChild = false,
  className,
  isActive = false,
  size = "md",
  ...props
}: SidebarMenuSubButtonProps): JSX.Element {
  const Component = asChild ? Slot.Root : "a";

  return (
    <Component
      className={cn(
        "flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground outline-none group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring focus-visible:outline-solid active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs rtl:translate-x-px data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground",
        className,
      )}
      data-active={isActive}
      data-sidebar="menu-sub-button"
      data-size={size}
      data-slot="sidebar-menu-sub-button"
      {...props}
    />
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────

// The sheet takes over below the preset's `sidebar:` breakpoint, so JS matches the value that CSS resolved.
function useIsBelowSidebarBreakpoint(): boolean {
  const [breakpoint] = useState(readSidebarBreakpoint);

  return useMediaQuery(`(width < ${breakpoint})`);
}

function readSidebarBreakpoint(): string {
  if (typeof document === "undefined") {
    return SIDEBAR_BREAKPOINT_FALLBACK;
  }

  const breakpoint = getComputedStyle(document.documentElement).getPropertyValue("--sidebar-breakpoint").trim();

  return breakpoint === "" ? SIDEBAR_BREAKPOINT_FALLBACK : breakpoint;
}

// Leaves the key to a handler that already took it, to an IME mid-composition, and to fields where it edits text.
function isSidebarShortcut(event: KeyboardEvent, shortcutKey: string): boolean {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.repeat ||
    event.altKey ||
    event.shiftKey ||
    !(event.metaKey || event.ctrlKey) ||
    event.key.toLowerCase() !== shortcutKey.toLowerCase()
  ) {
    return false;
  }

  const target = event.composedPath()[0];

  return !(
    isFocusable(target) &&
    (("isContentEditable" in target && target.isContentEditable) || target.matches("input, select, textarea"))
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
};
export type {
  SidebarContentProps,
  SidebarFooterProps,
  SidebarGroupActionProps,
  SidebarGroupContentProps,
  SidebarGroupLabelProps,
  SidebarGroupProps,
  SidebarHeaderProps,
  SidebarInputProps,
  SidebarInsetProps,
  SidebarMenuActionProps,
  SidebarMenuBadgeProps,
  SidebarMenuButtonProps,
  SidebarMenuItemProps,
  SidebarMenuProps,
  SidebarMenuSkeletonProps,
  SidebarMenuSubButtonProps,
  SidebarMenuSubItemProps,
  SidebarMenuSubProps,
  SidebarProps,
  SidebarProviderProps,
  SidebarRailProps,
  SidebarSeparatorProps,
  SidebarTriggerProps,
};
