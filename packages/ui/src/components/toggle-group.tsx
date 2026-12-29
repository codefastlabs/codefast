import { composeEventHandlers, Context, useComposedRefs, useControllableState } from "radix-ui/internal";
import * as ToggleGroupPrimitive from "radix-ui/toggle-group";
import type { ComponentProps, CSSProperties, JSX, RefObject } from "react";
import { useRef, useState } from "react";

import { useFieldsetDisabled } from "#hooks/use-fieldset-disabled";
import type { VariantProps } from "#lib/utils";
import { cn } from "#lib/utils";
import { toggleVariants } from "#variants/toggle";

// ── Context: ToggleGroup ─────────────────────────────────────────────────────────────────────────────────────────────

const TOGGLE_GROUP_NAME = "ToggleGroup";

// A type alias, since an interface cannot extend the type parameter `P` it scopes.
type ScopedProps<P> = P & { __scopeToggleGroup?: Context.Scope };

const [createToggleGroupContext] = Context.createContextScope(TOGGLE_GROUP_NAME, [
  ToggleGroupPrimitive.createToggleGroupScope,
]);

const useToggleGroupScope = ToggleGroupPrimitive.createToggleGroupScope();

const [ToggleGroupProvider, useToggleGroupContext] = createToggleGroupContext<
  VariantProps<typeof toggleVariants> & {
    /** A single group's checked value; `undefined` in a multiple group or while nothing is checked. */
    checkedValue: string | undefined;
    /** How many navigation keys' roving-focus moves are still queued; an item focused by one checks itself. */
    pendingKeyboardMovesRef: RefObject<number>;
    orientation?: "horizontal" | "vertical";
    spacing?: number;
  }
>(TOGGLE_GROUP_NAME);

/** The keys Radix's roving focus moves focus on: arrows to a neighbour, Home and PageUp first, End and PageDown last. */
const NAVIGATION_KEYS = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp",
]);

// ── Component: ToggleGroup ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @remarks A type alias, since Radix's root props are a union over `type` that only `&` distributes into.
 *
 * @since 0.3.16-canary.0
 */
type ToggleGroupProps = ComponentProps<typeof ToggleGroupPrimitive.Root> & {
  /**
   * Whether the items sit in a row, as they do without it, or in a stack. Once set, only the arrow keys along it move
   * the focus.
   */
  orientation?: "horizontal" | "vertical";
  /**
   * The height of the items, as on `Toggle`; it wins over an item's own.
   *
   * @defaultValue `"default"`
   */
  size?: VariantProps<typeof toggleVariants>["size"];
  /**
   * The gap between the items, on Tailwind's spacing scale, where `2` is 8px; `0` joins them into one bar.
   *
   * @defaultValue 2
   */
  spacing?: number;
  /**
   * Whether one item can be pressed at a time, or several; `value` is a string for one and an array for several.
   */
  type: ComponentProps<typeof ToggleGroupPrimitive.Root>["type"];
  /**
   * Whether each item has a border, as on `Toggle`; it wins over an item's own.
   *
   * @defaultValue `"default"`
   */
  variant?: VariantProps<typeof toggleVariants>["variant"];
};

/**
 * @since 0.3.16-canary.0
 */
function ToggleGroup({
  __scopeToggleGroup,
  children,
  className,
  disabled,
  orientation,
  ref,
  size,
  spacing = 2,
  style,
  variant,
  onKeyDown,
  ...props
}: ScopedProps<ToggleGroupProps>): JSX.Element {
  const toggleGroupScope = useToggleGroupScope(__scopeToggleGroup);
  const pendingKeyboardMovesRef = useRef(0);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, setRoot);
  // A browser takes the items in a disabled fieldset out of use, and the group would stay a Tab stop with none in it.
  const isFieldsetDisabled = useFieldsetDisabled(root);
  // A single group's value is held here, controlled or not, so each item knows whether it is the tab stop.
  const [singleValue, setSingleValue] = useControllableState<string>({
    caller: TOGGLE_GROUP_NAME,
    defaultProp: props.type === "single" ? (props.defaultValue ?? "") : "",
    onChange: props.type === "single" ? props.onValueChange : undefined,
    prop: props.type === "single" ? props.value : undefined,
  });
  const rootProps = props.type === "single" ? { ...props, onValueChange: setSingleValue, value: singleValue } : props;

  return (
    <ToggleGroupProvider
      checkedValue={props.type === "single" && singleValue !== "" ? singleValue : undefined}
      pendingKeyboardMovesRef={pendingKeyboardMovesRef}
      orientation={orientation ?? "horizontal"}
      scope={__scopeToggleGroup}
      size={size}
      spacing={spacing}
      variant={variant}
    >
      <ToggleGroupPrimitive.Root
        ref={composedRef}
        className={cn(
          "group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] rounded-lg data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[spacing=0]:aria-invalid:ring-3 data-[spacing=0]:aria-invalid:ring-destructive/20 data-[spacing=0]:data-[variant=outline]:shadow-xs dark:data-[spacing=0]:aria-invalid:ring-destructive/40 data-vertical:flex-col data-vertical:items-stretch",
          className,
        )}
        aria-orientation={orientation}
        data-orientation={orientation ?? "horizontal"}
        data-size={size}
        data-slot="toggle-group"
        data-spacing={spacing}
        data-variant={variant}
        disabled={disabled || isFieldsetDisabled}
        style={{ "--gap": spacing, ...style } as CSSProperties}
        // Only an orientation the caller sets limits the arrow keys to one axis; Radix moves on every arrow without one.
        {...(orientation === undefined ? {} : { orientation })}
        {...toggleGroupScope}
        {...rootProps}
        // Owned: a single group is a radio group, so a key that moves focus also checks the item it lands on. The
        // item's roving-focus handler queues that focus before this bubbled handler runs, so the decrement queued here
        // runs after it. A count, not a flag: when keys arrive faster than their moves run, an earlier key's decrement
        // must not cancel a later key's pending move. The roving handler prevents the key's default, so this one runs
        // whether or not it was prevented.
        onKeyDown={(event) => {
          onKeyDown?.(event);

          if (props.type !== "single" || !NAVIGATION_KEYS.has(event.key)) {
            return;
          }

          pendingKeyboardMovesRef.current += 1;
          setTimeout(() => {
            pendingKeyboardMovesRef.current -= 1;
          });
        }}
      >
        {children}
      </ToggleGroupPrimitive.Root>
    </ToggleGroupProvider>
  );
}

// ── Component: ToggleGroupItem ───────────────────────────────────────────────────────────────────────────────────────

const TOGGLE_GROUP_ITEM_NAME = "ToggleGroupItem";

/**
 * @since 0.3.16-canary.0
 */
interface ToggleGroupItemProps
  extends ScopedProps<ComponentProps<typeof ToggleGroupPrimitive.Item>>, VariantProps<typeof toggleVariants> {
  /**
   * The height of the item, when the group sets none.
   *
   * @defaultValue `"default"`
   */
  size?: VariantProps<typeof toggleVariants>["size"];
  /**
   * Whether the item has a border, when the group does not say.
   *
   * @defaultValue `"default"`
   */
  variant?: VariantProps<typeof toggleVariants>["variant"];
}

/**
 * @since 0.3.16-canary.0
 */
function ToggleGroupItem({
  __scopeToggleGroup,
  className,
  size = "default",
  value,
  variant = "default",
  onFocus,
  ...props
}: ToggleGroupItemProps): JSX.Element {
  const context = useToggleGroupContext(TOGGLE_GROUP_ITEM_NAME, __scopeToggleGroup);
  const toggleGroupScope = useToggleGroupScope(__scopeToggleGroup);

  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        "shrink-0 group-aria-invalid/toggle-group:border-destructive group-aria-invalid/toggle-group:ring-3 group-aria-invalid/toggle-group:ring-destructive/20 group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 group-data-[spacing=0]/toggle-group:shadow-none group-data-[spacing=0]/toggle-group:ring-0 focus:z-10 focus-visible:z-10 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pe-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:ps-1.5 aria-checked:bg-muted group-data-horizontal/toggle-group:data-[spacing=0]:first:rounded-s-lg group-data-vertical/toggle-group:data-[spacing=0]:first:rounded-t-lg group-data-horizontal/toggle-group:data-[spacing=0]:last:rounded-e-lg group-data-vertical/toggle-group:data-[spacing=0]:last:rounded-b-lg group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-s-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-s group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t dark:group-aria-invalid/toggle-group:border-destructive/50 dark:group-aria-invalid/toggle-group:ring-destructive/40",
        toggleVariants({
          className,
          size: context.size ?? size,
          variant: context.variant ?? variant,
        }),
      )}
      data-size={context.size ?? size}
      data-slot="toggle-group-item"
      data-spacing={context.spacing}
      data-variant={context.variant ?? variant}
      // Only a single group's checked item is the tab stop; with nothing checked, Radix's roving tab stop stays.
      {...(context.checkedValue === undefined ? {} : { tabIndex: value === context.checkedValue ? 0 : -1 })}
      value={value}
      {...toggleGroupScope}
      {...props}
      // Owned: checks the item a navigation key focused in a single group; clicking a checked item would uncheck it.
      onFocus={composeEventHandlers(onFocus, (event) => {
        if (
          context.pendingKeyboardMovesRef.current > 0 &&
          event.currentTarget.getAttribute("aria-checked") === "false"
        ) {
          event.currentTarget.click();
        }
      })}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { ToggleGroup, ToggleGroupItem };
export type { ToggleGroupItemProps, ToggleGroupProps };
