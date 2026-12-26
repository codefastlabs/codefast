import { CheckIcon, ChevronRightIcon } from "lucide-react";
import * as DropdownMenuPrimitive from "radix-ui/dropdown-menu";
import type { ComponentProps, JSX } from "react";

import { AfterMount } from "#lib/after-mount";
import { ClosingTap } from "#lib/closing-tap";
import { OpenOnTap } from "#lib/open-on-tap";
import { JoinsTrigger } from "#lib/own-ids";
import { POPUP_ARROW_PADDING, PopupArrow } from "#lib/popup-arrow";
import { KeepsHighlight } from "#lib/resting-mouse";
import { behaviorSlot } from "#lib/slot";
import { cn } from "#lib/utils";

// ── Component: DropdownMenu ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DropdownMenuProps = ComponentProps<typeof DropdownMenuPrimitive.Root>;

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenu({ ...props }: DropdownMenuProps): JSX.Element {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

// ── Component: DropdownMenuTrigger ───────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DropdownMenuTriggerProps = ComponentProps<typeof DropdownMenuPrimitive.Trigger>;

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuTrigger({
  asChild = false,
  children,
  onClick,
  onPointerDown,
  onPointerEnter,
  ...props
}: DropdownMenuTriggerProps): JSX.Element {
  return (
    <DropdownMenuPrimitive.Trigger asChild {...behaviorSlot("dropdown-menu-trigger", asChild)} {...props}>
      <OpenOnTap asChild={asChild} handlers={{ onClick, onPointerDown, onPointerEnter }}>
        {children}
      </OpenOnTap>
    </DropdownMenuPrimitive.Trigger>
  );
}

// ── Component: DropdownMenuGroup ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DropdownMenuGroupProps = ComponentProps<typeof DropdownMenuPrimitive.Group>;

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuGroup({ ...props }: DropdownMenuGroupProps): JSX.Element {
  return <DropdownMenuPrimitive.Group {...behaviorSlot("dropdown-menu-group", props.asChild)} {...props} />;
}

// ── Component: DropdownMenuSub ───────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DropdownMenuSubProps = ComponentProps<typeof DropdownMenuPrimitive.Sub>;

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuSub({ ...props }: DropdownMenuSubProps): JSX.Element {
  return <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />;
}

// ── Component: DropdownMenuRadioGroup ────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DropdownMenuRadioGroupProps extends ComponentProps<typeof DropdownMenuPrimitive.RadioGroup> {
  /**
   * Called with the `value` of the radio item someone picks.
   */
  onValueChange?: ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>["onValueChange"];
  /**
   * The `value` of the radio item that is on; the app keeps it.
   */
  value?: ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuRadioGroup({ ...props }: DropdownMenuRadioGroupProps): JSX.Element {
  return <DropdownMenuPrimitive.RadioGroup {...behaviorSlot("dropdown-menu-radio-group", props.asChild)} {...props} />;
}

// ── Component: DropdownMenuSubTrigger ────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DropdownMenuSubTriggerProps extends ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> {
  /**
   * Indents the text, to line it up with items that start with an icon.
   *
   * @defaultValue false
   */
  inset?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuSubTrigger({ children, className, inset, ...props }: DropdownMenuSubTriggerProps): JSX.Element {
  return (
    <DropdownMenuPrimitive.SubTrigger
      className={cn(
        "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-inset={inset}
      data-slot="dropdown-menu-sub-trigger"
      {...props}
    >
      {children}
      <ChevronRightIcon className="ms-auto rtl:rotate-180" />
    </DropdownMenuPrimitive.SubTrigger>
  );
}

// ── Component: DropdownMenuSubContent ────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DropdownMenuSubContentProps = ComponentProps<typeof DropdownMenuPrimitive.SubContent>;

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuSubContent({ className, ...props }: DropdownMenuSubContentProps): JSX.Element {
  return (
    <AfterMount>
      <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal">
        <KeepsHighlight>
          <JoinsTrigger>
            <DropdownMenuPrimitive.SubContent
              className={cn(
                "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-24 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 ease-snappy data-open:animate-in data-open:animation-duration-menu-in data-open:fade-in-0 data-open:zoom-in-95 has-data-[slot=dropdown-menu-arrow]:data-open:[animation-name:fade-in-place] data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-menu-out data-closed:fade-out-0 data-closed:zoom-out-95 has-data-[slot=dropdown-menu-arrow]:data-closed:[animation-name:fade-out-place] data-closed:data-side-top:slide-out-to-bottom-2 data-closed:data-side-right:slide-out-to-left-2 data-closed:data-side-bottom:slide-out-to-top-2 data-closed:data-side-left:slide-out-to-right-2",
                className,
              )}
              data-slot="dropdown-menu-sub-content"
              {...props}
            />
          </JoinsTrigger>
        </KeepsHighlight>
      </DropdownMenuPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: DropdownMenuContent ───────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DropdownMenuContentProps extends ComponentProps<typeof DropdownMenuPrimitive.Content> {
  /**
   * The part of the menu that lines up with the trigger: its start, its center or its end.
   *
   * @defaultValue `"start"`
   */
  align?: ComponentProps<typeof DropdownMenuPrimitive.Content>["align"];
  /**
   * How far the arrow stays from the corners, in pixels.
   *
   * @defaultValue 7
   */
  arrowPadding?: ComponentProps<typeof DropdownMenuPrimitive.Content>["arrowPadding"];
  /**
   * How far it stays from the trigger, in pixels.
   *
   * @defaultValue 4
   */
  sideOffset?: ComponentProps<typeof DropdownMenuPrimitive.Content>["sideOffset"];
}

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuContent({
  align = "start",
  arrowPadding = POPUP_ARROW_PADDING,
  className,
  sideOffset = 4,
  ...props
}: DropdownMenuContentProps): JSX.Element {
  return (
    <AfterMount>
      <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal">
        <ClosingTap>
          <KeepsHighlight>
            <JoinsTrigger>
              <DropdownMenuPrimitive.Content
                align={align}
                arrowPadding={arrowPadding}
                className={cn(
                  "z-50 max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 ease-snappy data-open:animate-in data-open:animation-duration-menu-in data-open:fade-in-0 data-open:zoom-in-95 has-data-[slot=dropdown-menu-arrow]:data-open:[animation-name:fade-in-place] data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-menu-out data-closed:fade-out-0 data-closed:zoom-out-95 has-data-[slot=dropdown-menu-arrow]:data-closed:[animation-name:fade-out-place] data-closed:data-side-top:slide-out-to-bottom-2 data-closed:data-side-right:slide-out-to-left-2 data-closed:data-side-bottom:slide-out-to-top-2 data-closed:data-side-left:slide-out-to-right-2",
                  className,
                )}
                data-slot="dropdown-menu-content"
                sideOffset={sideOffset}
                {...props}
              />
            </JoinsTrigger>
          </KeepsHighlight>
        </ClosingTap>
      </DropdownMenuPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: DropdownMenuItem ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DropdownMenuItemProps extends ComponentProps<typeof DropdownMenuPrimitive.Item> {
  /**
   * Indents the text, to line it up with items that start with an icon.
   *
   * @defaultValue false
   */
  inset?: boolean;
  /**
   * `destructive` draws the item in the destructive color, for one that deletes.
   *
   * @defaultValue `"default"`
   */
  variant?: "default" | "destructive";
}

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuItem({ className, inset, variant = "default", ...props }: DropdownMenuItemProps): JSX.Element {
  return (
    <DropdownMenuPrimitive.Item
      className={cn(
        "group/dropdown-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
        className,
      )}
      data-inset={inset}
      data-slot="dropdown-menu-item"
      data-variant={variant}
      {...props}
    />
  );
}

// ── Component: DropdownMenuCheckboxItem ──────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DropdownMenuCheckboxItemProps extends ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem> {
  /**
   * Indents the text, to line it up with items that start with an icon.
   *
   * @defaultValue false
   */
  inset?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuCheckboxItem({
  children,
  className,
  inset,
  ...props
}: DropdownMenuCheckboxItemProps): JSX.Element {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 ps-1.5 pe-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-inset={inset}
      data-slot="dropdown-menu-checkbox-item"
      {...props}
    >
      <span
        className="pointer-events-none absolute inset-e-2 flex items-center justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <DropdownMenuPrimitive.ItemIndicator>
          <CheckIcon />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

// ── Component: DropdownMenuRadioItem ─────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DropdownMenuRadioItemProps extends ComponentProps<typeof DropdownMenuPrimitive.RadioItem> {
  /**
   * Indents the text, to line it up with items that start with an icon.
   *
   * @defaultValue false
   */
  inset?: boolean;
  /**
   * What the group reports when someone picks this item.
   */
  value: ComponentProps<typeof DropdownMenuPrimitive.RadioItem>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuRadioItem({ children, className, inset, ...props }: DropdownMenuRadioItemProps): JSX.Element {
  return (
    <DropdownMenuPrimitive.RadioItem
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 ps-1.5 pe-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-inset={inset}
      data-slot="dropdown-menu-radio-item"
      {...props}
    >
      <span
        className="pointer-events-none absolute inset-e-2 flex items-center justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <DropdownMenuPrimitive.ItemIndicator>
          <CheckIcon />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  );
}

// ── Component: DropdownMenuLabel ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DropdownMenuLabelProps extends ComponentProps<typeof DropdownMenuPrimitive.Label> {
  /**
   * Indents the text, to line it up with items that start with an icon.
   *
   * @defaultValue false
   */
  inset?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuLabel({ className, inset, ...props }: DropdownMenuLabelProps): JSX.Element {
  return (
    <DropdownMenuPrimitive.Label
      className={cn("px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:ps-7", className)}
      data-inset={inset}
      data-slot="dropdown-menu-label"
      {...props}
    />
  );
}

// ── Component: DropdownMenuSeparator ─────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DropdownMenuSeparatorProps = ComponentProps<typeof DropdownMenuPrimitive.Separator>;

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuSeparator({ className, ...props }: DropdownMenuSeparatorProps): JSX.Element {
  return (
    <DropdownMenuPrimitive.Separator
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      data-slot="dropdown-menu-separator"
      {...props}
    />
  );
}

// ── Component: DropdownMenuShortcut ──────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DropdownMenuShortcutProps = ComponentProps<"span">;

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuShortcut({ className, ...props }: DropdownMenuShortcutProps): JSX.Element {
  return (
    <span
      className={cn(
        "ms-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground",
        className,
      )}
      data-slot="dropdown-menu-shortcut"
      {...props}
    />
  );
}

// ── Component: DropdownMenuArrow ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DropdownMenuArrowProps = ComponentProps<typeof DropdownMenuPrimitive.Arrow>;

/**
 * @since 0.3.16-canary.0
 */
function DropdownMenuArrow({ ...props }: DropdownMenuArrowProps): JSX.Element {
  return <PopupArrow data-slot="dropdown-menu-arrow" primitive={DropdownMenuPrimitive.Arrow} {...props} />;
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  DropdownMenu,
  DropdownMenuArrow,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
};
export type {
  DropdownMenuArrowProps,
  DropdownMenuCheckboxItemProps,
  DropdownMenuContentProps,
  DropdownMenuGroupProps,
  DropdownMenuItemProps,
  DropdownMenuLabelProps,
  DropdownMenuProps,
  DropdownMenuRadioGroupProps,
  DropdownMenuRadioItemProps,
  DropdownMenuSeparatorProps,
  DropdownMenuShortcutProps,
  DropdownMenuSubContentProps,
  DropdownMenuSubProps,
  DropdownMenuSubTriggerProps,
  DropdownMenuTriggerProps,
};
