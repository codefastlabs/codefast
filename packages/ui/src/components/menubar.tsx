import { CheckIcon, ChevronRightIcon } from "lucide-react";
import * as MenubarPrimitive from "radix-ui/menubar";
import type { ComponentProps, JSX } from "react";

import { AfterMount } from "#lib/after-mount";
import { OpenOnTap } from "#lib/open-on-tap";
import { JoinsTrigger } from "#lib/own-ids";
import { POPUP_ARROW_PADDING, PopupArrow } from "#lib/popup-arrow";
import { KeepsHighlight } from "#lib/resting-mouse";
import { behaviorSlot } from "#lib/slot";
import { cn } from "#lib/utils";

// ── Component: Menubar ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface MenubarProps extends ComponentProps<typeof MenubarPrimitive.Root> {
  /**
   * The `value` of the menu that starts open, when `value` does not decide it.
   */
  defaultValue?: ComponentProps<typeof MenubarPrimitive.Root>["defaultValue"];
  /**
   * Called with the `value` of the menu that opens, or with an empty string when the last one closes.
   */
  onValueChange?: ComponentProps<typeof MenubarPrimitive.Root>["onValueChange"];
  /**
   * The `value` of the open menu, for an app that keeps it itself; an empty string closes them all.
   */
  value?: ComponentProps<typeof MenubarPrimitive.Root>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function Menubar({ className, ...props }: MenubarProps): JSX.Element {
  return (
    <MenubarPrimitive.Root
      className={cn("flex h-8 items-center gap-0.5 rounded-lg border p-0.75 shadow-xs", className)}
      data-slot="menubar"
      {...props}
    />
  );
}

// ── Component: MenubarMenu ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface MenubarMenuProps extends ComponentProps<typeof MenubarPrimitive.Menu> {
  /**
   * The menu's name in the menubar's `value`. Without it, the menu makes one of its own.
   */
  value?: ComponentProps<typeof MenubarPrimitive.Menu>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function MenubarMenu({ ...props }: MenubarMenuProps): JSX.Element {
  return <MenubarPrimitive.Menu data-slot="menubar-menu" {...props} />;
}

// ── Component: MenubarGroup ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type MenubarGroupProps = ComponentProps<typeof MenubarPrimitive.Group>;

/**
 * @since 0.3.16-canary.0
 */
function MenubarGroup({ ...props }: MenubarGroupProps): JSX.Element {
  return <MenubarPrimitive.Group {...behaviorSlot("menubar-group", props.asChild)} {...props} />;
}

// ── Component: MenubarSub ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type MenubarSubProps = ComponentProps<typeof MenubarPrimitive.Sub>;

/**
 * @since 0.3.16-canary.0
 */
function MenubarSub({ ...props }: MenubarSubProps): JSX.Element {
  return <MenubarPrimitive.Sub data-slot="menubar-sub" {...props} />;
}

// ── Component: MenubarRadioGroup ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface MenubarRadioGroupProps extends ComponentProps<typeof MenubarPrimitive.RadioGroup> {
  /**
   * Called with the `value` of the radio item someone picks.
   */
  onValueChange?: ComponentProps<typeof MenubarPrimitive.RadioGroup>["onValueChange"];
  /**
   * The `value` of the radio item that is on; the app keeps it.
   */
  value?: ComponentProps<typeof MenubarPrimitive.RadioGroup>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function MenubarRadioGroup({ ...props }: MenubarRadioGroupProps): JSX.Element {
  return <MenubarPrimitive.RadioGroup {...behaviorSlot("menubar-radio-group", props.asChild)} {...props} />;
}

// ── Component: MenubarTrigger ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type MenubarTriggerProps = ComponentProps<typeof MenubarPrimitive.Trigger>;

/**
 * @since 0.3.16-canary.0
 */
function MenubarTrigger({
  asChild = false,
  children,
  className,
  onClick,
  onPointerDown,
  onPointerEnter,
  ...props
}: MenubarTriggerProps): JSX.Element {
  return (
    <MenubarPrimitive.Trigger
      asChild
      className={cn(
        "flex items-center rounded-sm px-1.5 py-0.5 text-sm font-medium outline-none select-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid aria-expanded:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      data-slot="menubar-trigger"
      {...props}
    >
      <OpenOnTap asChild={asChild} handlers={{ onClick, onPointerDown, onPointerEnter }}>
        {children}
      </OpenOnTap>
    </MenubarPrimitive.Trigger>
  );
}

// ── Component: MenubarSubTrigger ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface MenubarSubTriggerProps extends ComponentProps<typeof MenubarPrimitive.SubTrigger> {
  /**
   * Indents the text, to line it up with checkbox and radio items, and with items that start with an icon.
   *
   * @defaultValue false
   */
  inset?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function MenubarSubTrigger({ children, className, inset, ...props }: MenubarSubTriggerProps): JSX.Element {
  return (
    <MenubarPrimitive.SubTrigger
      className={cn(
        "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-none select-none focus:bg-accent focus:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-inset={inset}
      data-slot="menubar-sub-trigger"
      {...props}
    >
      {children}
      <ChevronRightIcon className="ms-auto size-4 rtl:rotate-180" />
    </MenubarPrimitive.SubTrigger>
  );
}

// ── Component: MenubarSubContent ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type MenubarSubContentProps = ComponentProps<typeof MenubarPrimitive.SubContent>;

/**
 * @since 0.3.16-canary.0
 */
function MenubarSubContent({ className, ...props }: MenubarSubContentProps): JSX.Element {
  return (
    <AfterMount>
      <MenubarPrimitive.Portal data-slot="menubar-portal">
        <KeepsHighlight>
          <JoinsTrigger>
            <MenubarPrimitive.SubContent
              className={cn(
                "z-50 max-h-(--radix-menubar-content-available-height) min-w-32 origin-(--radix-menubar-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 ease-snappy data-open:animate-in data-open:animation-duration-menu-in data-open:fade-in-0 data-open:zoom-in-95 has-data-[slot=menubar-arrow]:data-open:[animation-name:fade-in-place] data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-menu-out data-closed:fade-out-0 data-closed:zoom-out-95 has-data-[slot=menubar-arrow]:data-closed:[animation-name:fade-out-place] data-closed:data-side-top:slide-out-to-bottom-2 data-closed:data-side-right:slide-out-to-left-2 data-closed:data-side-bottom:slide-out-to-top-2 data-closed:data-side-left:slide-out-to-right-2",
                className,
              )}
              data-slot="menubar-sub-content"
              {...props}
            />
          </JoinsTrigger>
        </KeepsHighlight>
      </MenubarPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: MenubarContent ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface MenubarContentProps extends ComponentProps<typeof MenubarPrimitive.Content> {
  /**
   * The part of the menu that lines up with the trigger: its start, its center or its end.
   *
   * @defaultValue `"start"`
   */
  align?: ComponentProps<typeof MenubarPrimitive.Content>["align"];
  /**
   * How far it moves in from the `start` or the `end` it lines up with, in pixels; below 0 it moves out.
   *
   * @defaultValue -4
   */
  alignOffset?: ComponentProps<typeof MenubarPrimitive.Content>["alignOffset"];
  /**
   * How far the arrow stays from the corners, in pixels.
   *
   * @defaultValue 7
   */
  arrowPadding?: ComponentProps<typeof MenubarPrimitive.Content>["arrowPadding"];
  /**
   * How far it stays from the trigger, in pixels.
   *
   * @defaultValue 8
   */
  sideOffset?: ComponentProps<typeof MenubarPrimitive.Content>["sideOffset"];
}

/**
 * @since 0.3.16-canary.0
 */
function MenubarContent({
  align = "start",
  alignOffset = -4,
  arrowPadding = POPUP_ARROW_PADDING,
  className,
  sideOffset = 8,
  ...props
}: MenubarContentProps): JSX.Element {
  return (
    <AfterMount>
      <MenubarPrimitive.Portal data-slot="menubar-portal">
        <KeepsHighlight>
          <JoinsTrigger>
            <MenubarPrimitive.Content
              align={align}
              alignOffset={alignOffset}
              arrowPadding={arrowPadding}
              // No exit animation: it would keep this content mounted while the bar moves to another menu, and Radix would take
              // the focus that menu gets as focus leaving this one, and close the bar.
              className={cn(
                "z-50 max-h-(--radix-menubar-content-available-height) min-w-36 origin-(--radix-menubar-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 ease-snappy data-open:animate-in data-open:animation-duration-menu-in data-open:fade-in-0 data-open:zoom-in-95 has-data-[slot=menubar-arrow]:data-open:[animation-name:fade-in-place] data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2",
                className,
              )}
              data-slot="menubar-content"
              sideOffset={sideOffset}
              {...props}
            />
          </JoinsTrigger>
        </KeepsHighlight>
      </MenubarPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: MenubarItem ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface MenubarItemProps extends ComponentProps<typeof MenubarPrimitive.Item> {
  /**
   * Indents the text, to line it up with checkbox and radio items, and with items that start with an icon.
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
function MenubarItem({ className, inset, variant = "default", ...props }: MenubarItemProps): JSX.Element {
  return (
    <MenubarPrimitive.Item
      className={cn(
        "group/menubar-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive!",
        className,
      )}
      data-inset={inset}
      data-slot="menubar-item"
      data-variant={variant}
      {...props}
    />
  );
}

// ── Component: MenubarCheckboxItem ───────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type MenubarCheckboxItemProps = ComponentProps<typeof MenubarPrimitive.CheckboxItem>;

/**
 * @since 0.3.16-canary.0
 */
function MenubarCheckboxItem({ children, className, ...props }: MenubarCheckboxItemProps): JSX.Element {
  return (
    <MenubarPrimitive.CheckboxItem
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 ps-7 pe-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-slot="menubar-checkbox-item"
      {...props}
    >
      <span className="pointer-events-none absolute inset-s-1.5 flex size-4 items-center justify-center [&_svg:not([class*='size-'])]:size-4">
        <MenubarPrimitive.ItemIndicator>
          <CheckIcon />
        </MenubarPrimitive.ItemIndicator>
      </span>
      {children}
    </MenubarPrimitive.CheckboxItem>
  );
}

// ── Component: MenubarRadioItem ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface MenubarRadioItemProps extends ComponentProps<typeof MenubarPrimitive.RadioItem> {
  /**
   * What the group reports when someone picks this item.
   */
  value: ComponentProps<typeof MenubarPrimitive.RadioItem>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function MenubarRadioItem({ children, className, ...props }: MenubarRadioItemProps): JSX.Element {
  return (
    <MenubarPrimitive.RadioItem
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 ps-7 pe-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-slot="menubar-radio-item"
      {...props}
    >
      <span className="pointer-events-none absolute inset-s-1.5 flex size-4 items-center justify-center [&_svg:not([class*='size-'])]:size-4">
        <MenubarPrimitive.ItemIndicator>
          <CheckIcon />
        </MenubarPrimitive.ItemIndicator>
      </span>
      {children}
    </MenubarPrimitive.RadioItem>
  );
}

// ── Component: MenubarLabel ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface MenubarLabelProps extends ComponentProps<typeof MenubarPrimitive.Label> {
  /**
   * Indents the text, to line it up with checkbox and radio items, and with items that start with an icon.
   *
   * @defaultValue false
   */
  inset?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function MenubarLabel({ className, inset, ...props }: MenubarLabelProps): JSX.Element {
  return (
    <MenubarPrimitive.Label
      className={cn("px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:ps-7", className)}
      data-inset={inset}
      data-slot="menubar-label"
      {...props}
    />
  );
}

// ── Component: MenubarSeparator ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type MenubarSeparatorProps = ComponentProps<typeof MenubarPrimitive.Separator>;

/**
 * @since 0.3.16-canary.0
 */
function MenubarSeparator({ className, ...props }: MenubarSeparatorProps): JSX.Element {
  return (
    <MenubarPrimitive.Separator
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      data-slot="menubar-separator"
      {...props}
    />
  );
}

// ── Component: MenubarShortcut ───────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type MenubarShortcutProps = ComponentProps<"span">;

/**
 * @since 0.3.16-canary.0
 */
function MenubarShortcut({ className, ...props }: MenubarShortcutProps): JSX.Element {
  return (
    <span
      className={cn(
        "ms-auto text-xs tracking-widest text-muted-foreground group-focus/menubar-item:text-accent-foreground",
        className,
      )}
      data-slot="menubar-shortcut"
      {...props}
    />
  );
}

// ── Component: MenubarArrow ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type MenubarArrowProps = ComponentProps<typeof MenubarPrimitive.Arrow>;

/**
 * @since 0.3.16-canary.0
 */
function MenubarArrow({ ...props }: MenubarArrowProps): JSX.Element {
  return <PopupArrow data-slot="menubar-arrow" primitive={MenubarPrimitive.Arrow} {...props} />;
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  Menubar,
  MenubarArrow,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
};
export type {
  MenubarArrowProps,
  MenubarCheckboxItemProps,
  MenubarContentProps,
  MenubarGroupProps,
  MenubarItemProps,
  MenubarLabelProps,
  MenubarMenuProps,
  MenubarProps,
  MenubarRadioGroupProps,
  MenubarRadioItemProps,
  MenubarSeparatorProps,
  MenubarShortcutProps,
  MenubarSubContentProps,
  MenubarSubProps,
  MenubarSubTriggerProps,
  MenubarTriggerProps,
};
