import { CheckIcon, ChevronRightIcon } from "lucide-react";
import * as ContextMenuPrimitive from "radix-ui/context-menu";
import type { ComponentProps, JSX } from "react";

import { AfterMount } from "#lib/after-mount";
import { ClosingTap } from "#lib/closing-tap";
import { JoinsTrigger } from "#lib/own-ids";
import { POPUP_ARROW_PADDING, PopupArrow } from "#lib/popup-arrow";
import { KeepsHighlight } from "#lib/resting-mouse";
import { behaviorSlot } from "#lib/slot";
import { cn } from "#lib/utils";

// ── Component: ContextMenu ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ContextMenuProps = ComponentProps<typeof ContextMenuPrimitive.Root>;

/**
 * @since 0.3.16-canary.0
 */
function ContextMenu({ ...props }: ContextMenuProps): JSX.Element {
  return <ContextMenuPrimitive.Root data-slot="context-menu" {...props} />;
}

// ── Component: ContextMenuTrigger ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ContextMenuTriggerProps extends ComponentProps<typeof ContextMenuPrimitive.Trigger> {
  /**
   * Whether the browser's own menu opens on the area, in place of this one.
   *
   * @defaultValue false
   */
  disabled?: ComponentProps<typeof ContextMenuPrimitive.Trigger>["disabled"];
}

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuTrigger({ className, ...props }: ContextMenuTriggerProps): JSX.Element {
  return (
    <ContextMenuPrimitive.Trigger
      className={cn("select-none", className)}
      data-slot="context-menu-trigger"
      {...props}
    />
  );
}

// ── Component: ContextMenuGroup ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ContextMenuGroupProps = ComponentProps<typeof ContextMenuPrimitive.Group>;

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuGroup({ ...props }: ContextMenuGroupProps): JSX.Element {
  return <ContextMenuPrimitive.Group {...behaviorSlot("context-menu-group", props.asChild)} {...props} />;
}

// ── Component: ContextMenuSub ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ContextMenuSubProps = ComponentProps<typeof ContextMenuPrimitive.Sub>;

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuSub({ ...props }: ContextMenuSubProps): JSX.Element {
  return <ContextMenuPrimitive.Sub data-slot="context-menu-sub" {...props} />;
}

// ── Component: ContextMenuRadioGroup ─────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ContextMenuRadioGroupProps extends ComponentProps<typeof ContextMenuPrimitive.RadioGroup> {
  /**
   * Called with the `value` of the radio item someone picks.
   */
  onValueChange?: ComponentProps<typeof ContextMenuPrimitive.RadioGroup>["onValueChange"];
  /**
   * The `value` of the radio item that is on; the app keeps it.
   */
  value?: ComponentProps<typeof ContextMenuPrimitive.RadioGroup>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuRadioGroup({ ...props }: ContextMenuRadioGroupProps): JSX.Element {
  return <ContextMenuPrimitive.RadioGroup {...behaviorSlot("context-menu-radio-group", props.asChild)} {...props} />;
}

// ── Component: ContextMenuSubTrigger ─────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ContextMenuSubTriggerProps extends ComponentProps<typeof ContextMenuPrimitive.SubTrigger> {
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
function ContextMenuSubTrigger({ children, className, inset, ...props }: ContextMenuSubTriggerProps): JSX.Element {
  return (
    <ContextMenuPrimitive.SubTrigger
      className={cn(
        "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-inset={inset}
      data-slot="context-menu-sub-trigger"
      {...props}
    >
      {children}
      <ChevronRightIcon className="ms-auto rtl:rotate-180" />
    </ContextMenuPrimitive.SubTrigger>
  );
}

// ── Component: ContextMenuSubContent ─────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ContextMenuSubContentProps = ComponentProps<typeof ContextMenuPrimitive.SubContent>;

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuSubContent({ className, ...props }: ContextMenuSubContentProps): JSX.Element {
  return (
    <AfterMount>
      <ContextMenuPrimitive.Portal data-slot="context-menu-portal">
        <KeepsHighlight>
          <JoinsTrigger>
            <ContextMenuPrimitive.SubContent
              className={cn(
                "z-50 max-h-(--radix-context-menu-content-available-height) min-w-32 origin-(--radix-context-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 ease-snappy data-open:animate-in data-open:animation-duration-menu-in data-open:fade-in-0 data-open:zoom-in-95 has-data-[slot=context-menu-arrow]:data-open:[animation-name:fade-in-place] data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-menu-out data-closed:fade-out-0 data-closed:zoom-out-95 has-data-[slot=context-menu-arrow]:data-closed:[animation-name:fade-out-place] data-closed:data-side-top:slide-out-to-bottom-2 data-closed:data-side-right:slide-out-to-left-2 data-closed:data-side-bottom:slide-out-to-top-2 data-closed:data-side-left:slide-out-to-right-2",
                className,
              )}
              data-slot="context-menu-sub-content"
              {...props}
            />
          </JoinsTrigger>
        </KeepsHighlight>
      </ContextMenuPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: ContextMenuContent ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ContextMenuContentProps extends ComponentProps<typeof ContextMenuPrimitive.Content> {
  /**
   * The part of the menu that lines up with the pointer: its start, its center or its end.
   *
   * @defaultValue `"start"`
   */
  align?: ComponentProps<typeof ContextMenuPrimitive.Content>["align"];
  /**
   * How far the arrow stays from the corners, in pixels.
   *
   * @defaultValue 10
   */
  arrowPadding?: ComponentProps<typeof ContextMenuPrimitive.Content>["arrowPadding"];
  /**
   * The side of the pointer the menu opens on; without room there, it takes the opposite one.
   *
   * @defaultValue `"right"`
   */
  side?: ComponentProps<typeof ContextMenuPrimitive.Content>["side"];
  /**
   * How far the menu stays from the pointer, in pixels.
   *
   * @defaultValue 2
   */
  sideOffset?: ComponentProps<typeof ContextMenuPrimitive.Content>["sideOffset"];
}

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuContent({
  // Radix turns the arrow of a menu beside the pointer after measuring it, so it lands nearer to the corner.
  arrowPadding = POPUP_ARROW_PADDING + 3,
  className,
  ...props
}: ContextMenuContentProps): JSX.Element {
  return (
    <AfterMount>
      <ContextMenuPrimitive.Portal data-slot="context-menu-portal">
        <ClosingTap>
          <KeepsHighlight>
            <ContextMenuPrimitive.Content
              arrowPadding={arrowPadding}
              className={cn(
                "z-50 max-h-(--radix-context-menu-content-available-height) min-w-36 origin-(--radix-context-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 ease-snappy data-open:animate-in data-open:animation-duration-menu-in data-open:fade-in-0 data-open:zoom-in-95 has-data-[slot=context-menu-arrow]:data-open:[animation-name:fade-in-place] data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-menu-out data-closed:fade-out-0 data-closed:zoom-out-95 has-data-[slot=context-menu-arrow]:data-closed:[animation-name:fade-out-place] data-closed:data-side-top:slide-out-to-bottom-2 data-closed:data-side-right:slide-out-to-left-2 data-closed:data-side-bottom:slide-out-to-top-2 data-closed:data-side-left:slide-out-to-right-2",
                className,
              )}
              data-slot="context-menu-content"
              {...props}
            />
          </KeepsHighlight>
        </ClosingTap>
      </ContextMenuPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: ContextMenuItem ───────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ContextMenuItemProps extends ComponentProps<typeof ContextMenuPrimitive.Item> {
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
function ContextMenuItem({ className, inset, variant = "default", ...props }: ContextMenuItemProps): JSX.Element {
  return (
    <ContextMenuPrimitive.Item
      className={cn(
        "group/context-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 focus:*:[svg]:text-accent-foreground data-[variant=destructive]:*:[svg]:text-destructive",
        className,
      )}
      data-inset={inset}
      data-slot="context-menu-item"
      data-variant={variant}
      {...props}
    />
  );
}

// ── Component: ContextMenuCheckboxItem ───────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ContextMenuCheckboxItemProps extends ComponentProps<typeof ContextMenuPrimitive.CheckboxItem> {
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
function ContextMenuCheckboxItem({ children, className, inset, ...props }: ContextMenuCheckboxItemProps): JSX.Element {
  return (
    <ContextMenuPrimitive.CheckboxItem
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 ps-1.5 pe-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-inset={inset}
      data-slot="context-menu-checkbox-item"
      {...props}
    >
      <span className="pointer-events-none absolute inset-e-2">
        <ContextMenuPrimitive.ItemIndicator>
          <CheckIcon />
        </ContextMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </ContextMenuPrimitive.CheckboxItem>
  );
}

// ── Component: ContextMenuRadioItem ──────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ContextMenuRadioItemProps extends ComponentProps<typeof ContextMenuPrimitive.RadioItem> {
  /**
   * Indents the text, to line it up with items that start with an icon.
   *
   * @defaultValue false
   */
  inset?: boolean;
  /**
   * What the group reports when someone picks this item.
   */
  value: ComponentProps<typeof ContextMenuPrimitive.RadioItem>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuRadioItem({ children, className, inset, ...props }: ContextMenuRadioItemProps): JSX.Element {
  return (
    <ContextMenuPrimitive.RadioItem
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 ps-1.5 pe-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-inset={inset}
      data-slot="context-menu-radio-item"
      {...props}
    >
      <span className="pointer-events-none absolute inset-e-2">
        <ContextMenuPrimitive.ItemIndicator>
          <CheckIcon />
        </ContextMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </ContextMenuPrimitive.RadioItem>
  );
}

// ── Component: ContextMenuLabel ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ContextMenuLabelProps extends ComponentProps<typeof ContextMenuPrimitive.Label> {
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
function ContextMenuLabel({ className, inset, ...props }: ContextMenuLabelProps): JSX.Element {
  return (
    <ContextMenuPrimitive.Label
      className={cn("px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:ps-7", className)}
      data-inset={inset}
      data-slot="context-menu-label"
      {...props}
    />
  );
}

// ── Component: ContextMenuSeparator ──────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ContextMenuSeparatorProps = ComponentProps<typeof ContextMenuPrimitive.Separator>;

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuSeparator({ className, ...props }: ContextMenuSeparatorProps): JSX.Element {
  return (
    <ContextMenuPrimitive.Separator
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      data-slot="context-menu-separator"
      {...props}
    />
  );
}

// ── Component: ContextMenuShortcut ───────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ContextMenuShortcutProps = ComponentProps<"span">;

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuShortcut({ className, ...props }: ContextMenuShortcutProps): JSX.Element {
  return (
    <span
      className={cn(
        "ms-auto text-xs tracking-widest text-muted-foreground group-focus/context-menu-item:text-accent-foreground",
        className,
      )}
      data-slot="context-menu-shortcut"
      {...props}
    />
  );
}

// ── Component: ContextMenuArrow ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ContextMenuArrowProps = ComponentProps<typeof ContextMenuPrimitive.Arrow>;

/**
 * @since 0.3.16-canary.0
 */
function ContextMenuArrow({ ...props }: ContextMenuArrowProps): JSX.Element {
  return <PopupArrow data-slot="context-menu-arrow" primitive={ContextMenuPrimitive.Arrow} {...props} />;
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  ContextMenu,
  ContextMenuArrow,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
};
export type {
  ContextMenuArrowProps,
  ContextMenuCheckboxItemProps,
  ContextMenuContentProps,
  ContextMenuGroupProps,
  ContextMenuItemProps,
  ContextMenuLabelProps,
  ContextMenuProps,
  ContextMenuRadioGroupProps,
  ContextMenuRadioItemProps,
  ContextMenuSeparatorProps,
  ContextMenuShortcutProps,
  ContextMenuSubContentProps,
  ContextMenuSubProps,
  ContextMenuSubTriggerProps,
  ContextMenuTriggerProps,
};
