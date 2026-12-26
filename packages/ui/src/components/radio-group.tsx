import * as RadioGroupPrimitive from "radix-ui/radio-group";
import type { ComponentProps, JSX } from "react";

import { useRadioNavigation } from "#hooks/use-radio-navigation";
import { cn } from "#lib/utils";

// ── Component: RadioGroup ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface RadioGroupProps extends ComponentProps<typeof RadioGroupPrimitive.Root> {
  /**
   * The value of the item checked at first, when `value` does not decide it.
   */
  defaultValue?: ComponentProps<typeof RadioGroupPrimitive.Root>["defaultValue"];
  /**
   * Called with an item's `value` when it becomes checked.
   */
  onValueChange?: ComponentProps<typeof RadioGroupPrimitive.Root>["onValueChange"];
  /**
   * Which arrow keys move between the items: Left and Right, or Up and Down. Without it all four do; it does not lay
   * the items out.
   */
  orientation?: ComponentProps<typeof RadioGroupPrimitive.Root>["orientation"];
  /**
   * The checked item's value, for an app that keeps it itself; `null` checks none.
   */
  value?: ComponentProps<typeof RadioGroupPrimitive.Root>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function RadioGroup({ className, onFocus, onKeyDown, ...props }: RadioGroupProps): JSX.Element {
  const navigation = useRadioNavigation({ onFocus, onKeyDown });

  return (
    <RadioGroupPrimitive.Root
      className={cn("group/radio-group flex flex-col gap-2", className)}
      data-slot="radio-group"
      {...props}
      {...navigation}
    />
  );
}

// ── Component: RadioGroupItem ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @remarks `checked` and `required` are left out, since the group's `value` and `required` decide both.
 *
 * @since 0.3.16-canary.0
 */
interface RadioGroupItemProps extends Omit<ComponentProps<typeof RadioGroupPrimitive.Item>, "checked" | "required"> {
  /**
   * What the group reports while this item is checked.
   */
  value: ComponentProps<typeof RadioGroupPrimitive.Item>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function RadioGroupItem({ className, ...props }: RadioGroupItemProps): JSX.Element {
  return (
    <RadioGroupPrimitive.Item
      className={cn(
        // The browser focuses the hidden input after the button when it refuses a form for want of a value.
        "group/radio-group-item peer relative flex aspect-square size-4 shrink-0 rounded-full border border-control outline-none group-aria-invalid/radio-group:border-destructive group-aria-invalid/radio-group:ring-3 group-aria-invalid/radio-group:ring-destructive/20 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-50 has-[+input[aria-hidden=true]:focus]:outline-2 has-[+input[aria-hidden=true]:focus]:outline-offset-2 has-[+input[aria-hidden=true]:focus]:outline-ring has-[+input[aria-hidden=true]:focus]:outline-solid group-aria-invalid/radio-group:aria-checked:border-primary aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:group-aria-invalid/radio-group:border-destructive/50 dark:group-aria-invalid/radio-group:ring-destructive/40 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary",
        className,
      )}
      data-slot="radio-group-item"
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        className="flex size-4 items-center justify-center"
        data-slot="radio-group-indicator"
      >
        <span className="absolute inset-s-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 animate-in rounded-full bg-primary-foreground duration-control-indicator ease-spring zoom-in-50 rtl:translate-x-1/2" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { RadioGroup, RadioGroupItem };
export type { RadioGroupItemProps, RadioGroupProps };
