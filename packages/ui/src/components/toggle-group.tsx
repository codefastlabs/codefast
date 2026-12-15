import { composeEventHandlers, Context } from "radix-ui/internal";
import * as ToggleGroupPrimitive from "radix-ui/toggle-group";
import type { ComponentProps, CSSProperties, JSX, RefObject } from "react";
import { useRef } from "react";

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
    /** Set while an arrow key's roving-focus move is pending, so a single group's item checks on that focus. */
    arrowKeyNavigationRef: RefObject<boolean>;
    orientation?: "horizontal" | "vertical";
    spacing?: number;
  }
>(TOGGLE_GROUP_NAME);

const ARROW_KEYS = new Set(["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp"]);

// ── Component: ToggleGroup ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @remarks A type alias, since Radix's root props are a union over `type` that only `&` distributes into.
 *
 * @since 0.3.16-canary.0
 */
type ToggleGroupProps = ComponentProps<typeof ToggleGroupPrimitive.Root> &
  VariantProps<typeof toggleVariants> & {
    orientation?: "horizontal" | "vertical";
    spacing?: number;
  };

/**
 * @since 0.3.16-canary.0
 */
function ToggleGroup({
  __scopeToggleGroup,
  children,
  className,
  orientation = "horizontal",
  size,
  spacing = 2,
  variant,
  onKeyDown,
  ...props
}: ScopedProps<ToggleGroupProps>): JSX.Element {
  const toggleGroupScope = useToggleGroupScope(__scopeToggleGroup);
  const arrowKeyNavigationRef = useRef(false);

  return (
    <ToggleGroupProvider
      arrowKeyNavigationRef={arrowKeyNavigationRef}
      orientation={orientation}
      scope={__scopeToggleGroup}
      size={size}
      spacing={spacing}
      variant={variant}
    >
      <ToggleGroupPrimitive.Root
        className={cn(
          "group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] rounded-lg data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[spacing=0]:data-[variant=outline]:shadow-xs data-vertical:flex-col data-vertical:items-stretch",
          className,
        )}
        data-orientation={orientation}
        data-size={size}
        data-slot="toggle-group"
        data-spacing={spacing}
        data-variant={variant}
        style={{ "--gap": spacing } as CSSProperties}
        {...toggleGroupScope}
        {...props}
        // Owned: a single group is a radio group, so an arrow key moves focus and checks the item it lands on. The
        // item's roving-focus handler queues that focus before this bubbled handler runs, so the reset queued here
        // runs after it, and an arrow that moves nothing leaves no flag behind. That handler also prevents the
        // arrow's default, so this one runs whether or not the event was prevented.
        onKeyDown={(event) => {
          onKeyDown?.(event);

          if (props.type !== "single" || !ARROW_KEYS.has(event.key)) {
            return;
          }

          arrowKeyNavigationRef.current = true;
          setTimeout(() => {
            arrowKeyNavigationRef.current = false;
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
  extends ScopedProps<ComponentProps<typeof ToggleGroupPrimitive.Item>>, VariantProps<typeof toggleVariants> {}

/**
 * @since 0.3.16-canary.0
 */
function ToggleGroupItem({
  __scopeToggleGroup,
  className,
  size = "default",
  variant = "default",
  onFocus,
  ...props
}: ToggleGroupItemProps): JSX.Element {
  const context = useToggleGroupContext(TOGGLE_GROUP_ITEM_NAME, __scopeToggleGroup);
  const toggleGroupScope = useToggleGroupScope(__scopeToggleGroup);

  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        "shrink-0 group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 group-data-[spacing=0]/toggle-group:shadow-none focus:z-10 focus-visible:z-10 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pe-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:ps-1.5 aria-checked:bg-muted group-data-horizontal/toggle-group:data-[spacing=0]:first:rounded-s-lg group-data-vertical/toggle-group:data-[spacing=0]:first:rounded-t-lg group-data-horizontal/toggle-group:data-[spacing=0]:last:rounded-e-lg group-data-vertical/toggle-group:data-[spacing=0]:last:rounded-b-lg group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-s-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-s group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t",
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
      {...toggleGroupScope}
      {...props}
      // Owned: checks the item an arrow key focused in a single group; clicking a checked item would uncheck it.
      onFocus={composeEventHandlers(onFocus, (event) => {
        if (context.arrowKeyNavigationRef.current && event.currentTarget.getAttribute("aria-checked") === "false") {
          event.currentTarget.click();
        }
      })}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { ToggleGroup, ToggleGroupItem };
export type { ToggleGroupItemProps, ToggleGroupProps };
