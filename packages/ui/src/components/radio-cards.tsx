import * as RadioGroupPrimitive from "radix-ui/radio-group";
import type { ComponentProps, JSX } from "react";

import { Label } from "#components/label";
import { useRadioNavigation } from "#hooks/use-radio-navigation";
import { KeepsHeldValue } from "#lib/held-value";
import { behaviorSlot } from "#lib/slot";
import { TwinInStep } from "#lib/twin-in-step";
import { cn } from "#lib/utils";

// ── Component: RadioCards ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface RadioCardsProps extends ComponentProps<typeof RadioGroupPrimitive.Root> {
  /**
   * The value of the item checked at first, when `value` does not decide it.
   */
  defaultValue?: ComponentProps<typeof RadioGroupPrimitive.Root>["defaultValue"];
  /**
   * Called with an item's `value` when it becomes checked.
   */
  onValueChange?: ComponentProps<typeof RadioGroupPrimitive.Root>["onValueChange"];
  /**
   * The way the items run, for a screen reader. It does not lay them out, and all four arrow keys work with either.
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
function RadioCards({ className, onFocus, onKeyDown, onValueChange, ...props }: RadioCardsProps): JSX.Element {
  const navigation = useRadioNavigation({ onFocus, onKeyDown });

  return (
    <KeepsHeldValue value={props.value} onValueChange={onValueChange}>
      <RadioGroupPrimitive.Root
        className={cn("group/radio-cards", className)}
        {...behaviorSlot("radio-cards", props.asChild)}
        {...props}
        {...navigation}
      />
    </KeepsHeldValue>
  );
}

// ── Component: RadioCardsItem ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @remarks `checked` and `required` are left out, since the group's `value` and `required` decide both.
 *
 * @since 0.3.16-canary.0
 */
interface RadioCardsItemProps extends Omit<ComponentProps<typeof RadioGroupPrimitive.Item>, "checked" | "required"> {
  /**
   * Classes for the radio itself; `className` is for the card.
   */
  radioClassName?: string | undefined;
  /**
   * What the group reports while this item is checked.
   */
  value: ComponentProps<typeof RadioGroupPrimitive.Item>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function RadioCardsItem({ children, className, radioClassName, ...props }: RadioCardsItemProps): JSX.Element {
  return (
    <Label
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-input p-2.5 transition has-focus-visible:border-ring has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-[[data-slot=radio-card-item]:disabled]:opacity-50 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10",
        className,
      )}
      data-slot="radio-card"
    >
      <TwinInStep sendsForm>
        <RadioGroupPrimitive.Item
          className={cn(
            "peer relative mt-0.5 flex aspect-square size-4 shrink-0 rounded-full border border-control outline-none group-aria-invalid/radio-cards:border-destructive group-aria-invalid/radio-cards:ring-3 group-aria-invalid/radio-cards:ring-destructive/20 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed group-aria-invalid/radio-cards:aria-checked:border-primary aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:group-aria-invalid/radio-cards:border-destructive/50 dark:group-aria-invalid/radio-cards:ring-destructive/40 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary",
            radioClassName,
          )}
          data-slot="radio-card-item"
          {...props}
        >
          <RadioGroupPrimitive.Indicator
            className="flex size-4 items-center justify-center"
            data-slot="radio-card-indicator"
          >
            <span className="absolute inset-s-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 animate-in rounded-full bg-primary-foreground duration-control-indicator ease-spring zoom-in-50 rtl:translate-x-1/2" />
          </RadioGroupPrimitive.Indicator>
        </RadioGroupPrimitive.Item>
      </TwinInStep>
      {children}
    </Label>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { RadioCards, RadioCardsItem };
export type { RadioCardsItemProps, RadioCardsProps };
