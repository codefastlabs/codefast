import { CheckIcon, MinusIcon } from "lucide-react";
import type { ComponentProps, JSX } from "react";

import { Label } from "#components/label";
import { cn } from "#lib/utils";
import * as CheckboxGroupPrimitive from "#primitives/checkbox-group";

// ── Component: CheckboxCards ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CheckboxCardsProps = ComponentProps<typeof CheckboxGroupPrimitive.Root>;

/**
 * @since 0.3.16-canary.0
 */
function CheckboxCards({ className, ...props }: CheckboxCardsProps): JSX.Element {
  return (
    <CheckboxGroupPrimitive.Root
      className={cn("group/checkbox-cards", className)}
      data-slot="checkbox-cards"
      {...props}
    />
  );
}

// ── Component: CheckboxCardsItem ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface CheckboxCardsItemProps extends ComponentProps<typeof CheckboxGroupPrimitive.Item> {
  /**
   * Classes for the checkbox itself; `className` is for the card.
   */
  checkboxClassName?: string;
}

/**
 * @since 0.3.16-canary.0
 */
function CheckboxCardsItem({ checkboxClassName, children, className, ...props }: CheckboxCardsItemProps): JSX.Element {
  return (
    <Label
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-input p-2.5 transition has-focus-visible:border-ring has-disabled:opacity-50 has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-data-indeterminate:border-primary/30 has-data-indeterminate:bg-primary/5 has-[input[aria-hidden=true]:focus]:border-ring dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10 dark:has-data-indeterminate:border-primary/20 dark:has-data-indeterminate:bg-primary/10",
        className,
      )}
      data-slot="checkbox-card"
    >
      <CheckboxGroupPrimitive.Item
        className={cn(
          // The browser focuses the hidden input after the button when it refuses a form for want of a value.
          "peer relative mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border border-control shadow-xs transition-shadow duration-control ease-snappy outline-none group-has-disabled/field:opacity-50 group-aria-invalid/checkbox-cards:border-destructive group-aria-invalid/checkbox-cards:ring-3 group-aria-invalid/checkbox-cards:ring-destructive/20 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-50 has-[+input[aria-hidden=true]:focus]:outline-2 has-[+input[aria-hidden=true]:focus]:outline-offset-2 has-[+input[aria-hidden=true]:focus]:outline-ring has-[+input[aria-hidden=true]:focus]:outline-solid group-aria-invalid/checkbox-cards:aria-checked:border-primary aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:group-aria-invalid/checkbox-cards:border-destructive/50 dark:group-aria-invalid/checkbox-cards:ring-destructive/40 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-indeterminate:bg-primary",
          checkboxClassName,
        )}
        data-slot="checkbox-card-item"
        {...props}
      >
        <CheckboxGroupPrimitive.CheckboxGroupIndicator
          className="group/checkbox-card-indicator grid animate-in place-content-center text-current duration-control-indicator ease-spring zoom-in-50 [&>svg]:size-3.5"
          data-slot="checkbox-card-indicator"
        >
          <CheckIcon className="group-data-indeterminate/checkbox-card-indicator:hidden" />
          <MinusIcon className="hidden group-data-indeterminate/checkbox-card-indicator:block" />
        </CheckboxGroupPrimitive.CheckboxGroupIndicator>
      </CheckboxGroupPrimitive.Item>
      {children}
    </Label>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { CheckboxCards, CheckboxCardsItem };
export type { CheckboxCardsItemProps, CheckboxCardsProps };
