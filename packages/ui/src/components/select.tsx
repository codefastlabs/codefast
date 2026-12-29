import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import * as SelectPrimitive from "radix-ui/select";
import type { ComponentProps, JSX } from "react";

import { AfterMount } from "#lib/after-mount";
import { FollowsEvents, KeepsHeldValue } from "#lib/held-value";
import { NamesGroup } from "#lib/own-ids";
import { RefusedFocus } from "#lib/refused-focus";
import { KeepsHighlight } from "#lib/resting-mouse";
import { behaviorSlot } from "#lib/slot";
import { cn } from "#lib/utils";

// ── Component: Select ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SelectProps extends ComponentProps<typeof SelectPrimitive.Root> {
  /**
   * The value picked at first, when `value` does not decide it.
   */
  defaultValue?: ComponentProps<typeof SelectPrimitive.Root>["defaultValue"];
  /**
   * Called with the new value when someone picks an option.
   */
  onValueChange?: ComponentProps<typeof SelectPrimitive.Root>["onValueChange"];
  /**
   * The picked value, for an app that keeps it itself. An empty string shows the placeholder.
   */
  value?: ComponentProps<typeof SelectPrimitive.Root>["value"];
}

/**
 * The root that owns the value and the open state, controlled or not; with `name` it submits with a form like a
 * native select.
 *
 * @since 0.3.16-canary.0
 */
function Select({ onValueChange, ...props }: SelectProps): JSX.Element {
  return (
    <KeepsHeldValue value={props.value} onValueChange={onValueChange}>
      <SelectPrimitive.Root data-slot="select" {...props} />
    </KeepsHeldValue>
  );
}

// ── Component: SelectGroup ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SelectGroupProps = ComponentProps<typeof SelectPrimitive.Group>;

/**
 * A section of options that a screen reader announces under its {@link SelectLabel}.
 *
 * @since 0.3.16-canary.0
 */
function SelectGroup({ className, ...props }: SelectGroupProps): JSX.Element {
  return (
    <SelectPrimitive.Group
      className={cn("[[data-slot=select-group]+&]:mt-2", className)}
      data-slot="select-group"
      {...props}
    />
  );
}

// ── Component: SelectValue ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SelectValueProps extends ComponentProps<typeof SelectPrimitive.Value> {
  /**
   * What the trigger shows while nothing is picked.
   */
  placeholder?: ComponentProps<typeof SelectPrimitive.Value>["placeholder"];
}

/**
 * The selected option's text inside the trigger, or `placeholder` while nothing is selected.
 *
 * @since 0.3.16-canary.0
 */
function SelectValue({ ...props }: SelectValueProps): JSX.Element {
  return <SelectPrimitive.Value {...behaviorSlot("select-value", props.asChild)} {...props} />;
}

// ── Component: SelectTrigger ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SelectTriggerProps extends ComponentProps<typeof SelectPrimitive.Trigger> {
  /**
   * The height: `sm` is for a dense toolbar or a table row.
   *
   * @defaultValue `"default"`
   */
  size?: "default" | "sm";
}

/**
 * The button that opens the list and shows the selected value, with a chevron after it.
 *
 * @since 0.3.16-canary.0
 */
function SelectTrigger({ children, className, size = "default", ...props }: SelectTriggerProps): JSX.Element {
  return (
    <RefusedFocus>
      <FollowsEvents>
        <SelectPrimitive.Trigger
          className={cn(
            "flex w-fit max-w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border border-control bg-transparent py-2 ps-2.5 pe-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-placeholder:text-muted-foreground [&_[data-slot=select-value]_svg]:me-1.5 [&_[data-slot=select-value]_svg]:inline-block [&_[data-slot=select-value]_svg]:align-[-0.125em] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
            className,
          )}
          data-size={size}
          data-slot="select-trigger"
          {...props}
        >
          {children}
          <SelectPrimitive.Icon asChild>
            <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
      </FollowsEvents>
    </RefusedFocus>
  );
}

// ── Component: SelectScrollUpButton ──────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SelectScrollUpButtonProps = ComponentProps<typeof SelectPrimitive.ScrollUpButton>;

/**
 * The control that scrolls a long list up, which {@link SelectContent} always renders.
 *
 * @since 0.3.16-canary.0
 */
function SelectScrollUpButton({ className, ...props }: SelectScrollUpButtonProps): JSX.Element {
  return (
    <SelectPrimitive.ScrollUpButton
      className={cn(
        "z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-slot="select-scroll-up-button"
      {...props}
    >
      <ChevronUpIcon />
    </SelectPrimitive.ScrollUpButton>
  );
}

// ── Component: SelectScrollDownButton ────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SelectScrollDownButtonProps = ComponentProps<typeof SelectPrimitive.ScrollDownButton>;

/**
 * The control that scrolls a long list down, which {@link SelectContent} always renders.
 *
 * @since 0.3.16-canary.0
 */
function SelectScrollDownButton({ className, ...props }: SelectScrollDownButtonProps): JSX.Element {
  return (
    <SelectPrimitive.ScrollDownButton
      className={cn(
        "z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-slot="select-scroll-down-button"
      {...props}
    >
      <ChevronDownIcon />
    </SelectPrimitive.ScrollDownButton>
  );
}

// ── Component: SelectContent ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SelectContentProps extends ComponentProps<typeof SelectPrimitive.Content> {
  /**
   * The part of the list that lines up with the trigger, with `position="popper"`: its start, its center or its end.
   *
   * @defaultValue `"center"`
   */
  align?: ComponentProps<typeof SelectPrimitive.Content>["align"];
  /**
   * How far the list stays from the edges of the window, in pixels, with `position="popper"`: one number, or one for
   * each side.
   *
   * @defaultValue 10
   */
  collisionPadding?: ComponentProps<typeof SelectPrimitive.Content>["collisionPadding"];
  /**
   * Whether the list opens with the picked option over the trigger, or beside it. `side`, `align` and the offsets need
   * `popper`.
   *
   * @defaultValue `"item-aligned"`
   */
  position?: ComponentProps<typeof SelectPrimitive.Content>["position"];
}

/**
 * The popup list, rendered in a portal so a parent's `overflow: hidden` cannot clip it, with a scroll button at
 * each end.
 *
 * @since 0.3.16-canary.0
 */
function SelectContent({
  align = "center",
  children,
  className,
  position = "item-aligned",
  ...props
}: SelectContentProps): JSX.Element {
  return (
    <AfterMount>
      <SelectPrimitive.Portal data-slot="select-portal">
        <KeepsHighlight>
          <SelectPrimitive.Content
            align={align}
            className={cn(
              "relative z-50 max-h-(--radix-select-content-available-height) min-w-36 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 ease-snappy data-[align-trigger=true]:animate-none data-open:animate-in data-open:animation-duration-menu-in data-open:fade-in-0 data-open:zoom-in-95 data-open:data-side-top:slide-in-from-bottom-2 data-open:data-side-right:slide-in-from-left-2 data-open:data-side-bottom:slide-in-from-top-2 data-open:data-side-left:slide-in-from-right-2 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-menu-out data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:data-side-top:slide-out-to-bottom-2 data-closed:data-side-right:slide-out-to-left-2 data-closed:data-side-bottom:slide-out-to-top-2 data-closed:data-side-left:slide-out-to-right-2",
              position === "popper" &&
                "data-side-top:-translate-y-1 data-side-right:translate-x-1 rtl:data-side-right:-translate-x-1 data-side-bottom:translate-y-1 data-side-left:-translate-x-1 rtl:data-side-left:translate-x-1",
              className,
            )}
            data-align-trigger={position === "item-aligned"}
            data-slot="select-content"
            position={position}
            {...props}
          >
            <SelectScrollUpButton />
            <SelectPrimitive.Viewport
              className="scroll-py-1 p-1 data-[position=popper]:h-(--radix-select-trigger-height) data-[position=popper]:w-full data-[position=popper]:min-w-(--radix-select-trigger-width)"
              data-position={position}
            >
              {children}
            </SelectPrimitive.Viewport>
            <SelectScrollDownButton />
          </SelectPrimitive.Content>
        </KeepsHighlight>
      </SelectPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: SelectLabel ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SelectLabelProps = ComponentProps<typeof SelectPrimitive.Label>;

/**
 * The heading of a {@link SelectGroup}.
 *
 * @since 0.3.16-canary.0
 */
function SelectLabel({ className, ...props }: SelectLabelProps): JSX.Element {
  return (
    <NamesGroup>
      <SelectPrimitive.Label
        className={cn("px-1.5 py-1 text-xs text-muted-foreground", className)}
        data-slot="select-label"
        {...props}
      />
    </NamesGroup>
  );
}

// ── Component: SelectItem ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SelectItemProps extends ComponentProps<typeof SelectPrimitive.Item> {
  /**
   * The value the option stands for. An empty string makes an option that clears the choice.
   */
  value: ComponentProps<typeof SelectPrimitive.Item>["value"];
}

/**
 * An option, with a check beside it while it is selected; `value` is what the root reports.
 *
 * @since 0.3.16-canary.0
 */
function SelectItem({ children, className, ...props }: SelectItemProps): JSX.Element {
  return (
    <SelectPrimitive.Item
      className={cn(
        "relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 ps-1.5 pe-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
      )}
      data-slot="select-item"
      {...props}
    >
      <span className="pointer-events-none absolute inset-e-2 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="pointer-events-none" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

// ── Component: SelectSeparator ───────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SelectSeparatorProps = ComponentProps<typeof SelectPrimitive.Separator>;

/**
 * A rule between two groups of options.
 *
 * @since 0.3.16-canary.0
 */
function SelectSeparator({ className, ...props }: SelectSeparatorProps): JSX.Element {
  return (
    <SelectPrimitive.Separator
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      data-slot="select-separator"
      {...props}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};

export type {
  SelectContentProps,
  SelectGroupProps,
  SelectItemProps,
  SelectLabelProps,
  SelectProps,
  SelectScrollDownButtonProps,
  SelectScrollUpButtonProps,
  SelectSeparatorProps,
  SelectTriggerProps,
  SelectValueProps,
};
