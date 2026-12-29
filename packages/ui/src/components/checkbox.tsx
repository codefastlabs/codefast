import { CheckIcon, MinusIcon } from "lucide-react";
import * as CheckboxPrimitive from "radix-ui/checkbox";
import type { ComponentProps, JSX } from "react";

import { KeepsHeldValue } from "#lib/held-value";
import { TwinInStep } from "#lib/twin-in-step";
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
function Checkbox({ className, onCheckedChange, ...props }: CheckboxProps): JSX.Element {
  return (
    <TwinInStep sendsForm>
      <KeepsHeldValue value={props.checked} onCheckedChange={onCheckedChange}>
        <CheckboxPrimitive.Root
          className={cn(
            "peer relative flex size-4 shrink-0 items-center justify-center rounded-sm border border-control shadow-xs transition-shadow duration-control ease-snappy outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-indeterminate:bg-primary",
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
      </KeepsHeldValue>
    </TwinInStep>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Checkbox };
export type { CheckboxProps };
