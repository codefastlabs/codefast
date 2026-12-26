import { CheckIcon, MinusIcon } from "lucide-react";
import * as CheckboxPrimitive from "radix-ui/checkbox";
import type { ComponentProps, JSX } from "react";

import { cn } from "#lib/utils";

// ── Component: Checkbox ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface CheckboxProps extends ComponentProps<typeof CheckboxPrimitive.Root> {
  /**
   * Whether the box is checked, for an app that keeps the state itself; `"indeterminate"` draws a dash.
   */
  checked?: ComponentProps<typeof CheckboxPrimitive.Root>["checked"];
}

/**
 * @since 0.3.16-canary.0
 */
function Checkbox({ className, ...props }: CheckboxProps): JSX.Element {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        // The browser focuses the hidden input after the button when it refuses a form for want of a value.
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-sm border border-control shadow-xs transition-shadow duration-control ease-snappy outline-none group-has-disabled/field:opacity-50 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-50 has-[+input[aria-hidden=true]:focus]:outline-2 has-[+input[aria-hidden=true]:focus]:outline-offset-2 has-[+input[aria-hidden=true]:focus]:outline-ring has-[+input[aria-hidden=true]:focus]:outline-solid aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-indeterminate:bg-primary",
        className,
      )}
      data-slot="checkbox"
      {...props}
    >
      <CheckboxPrimitive.Indicator
        className="group/checkbox-indicator grid animate-in place-content-center text-current duration-control-indicator ease-spring zoom-in-50 [&>svg]:size-3.5"
        data-slot="checkbox-indicator"
      >
        <CheckIcon className="group-data-indeterminate/checkbox-indicator:hidden" />
        <MinusIcon className="hidden group-data-indeterminate/checkbox-indicator:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Checkbox };
export type { CheckboxProps };
