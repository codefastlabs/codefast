import * as SwitchPrimitives from "radix-ui/switch";
import type { ComponentProps, JSX } from "react";

import { KeepsHeldValue } from "#lib/held-value";
import { RefusedFocus } from "#lib/refused-focus";
import { cn } from "#lib/utils";

// ── Component: Switch ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SwitchProps extends ComponentProps<typeof SwitchPrimitives.Root> {
  /**
   * Whether the switch is on, for an app that keeps the state itself.
   */
  checked?: ComponentProps<typeof SwitchPrimitives.Root>["checked"];
  /**
   * Whether the switch starts on, when `checked` does not decide it.
   *
   * @defaultValue false
   */
  defaultChecked?: ComponentProps<typeof SwitchPrimitives.Root>["defaultChecked"];
  /**
   * Called with the new state when someone turns the switch on or off.
   */
  onCheckedChange?: ComponentProps<typeof SwitchPrimitives.Root>["onCheckedChange"];
  /**
   * How large the track and its thumb are.
   *
   * @defaultValue `"default"`
   */
  size?: "default" | "sm";
}

/**
 * @since 0.3.16-canary.0
 */
function Switch({ className, onCheckedChange, size = "default", ...props }: SwitchProps): JSX.Element {
  return (
    <RefusedFocus>
      <KeepsHeldValue value={props.checked} onCheckedChange={onCheckedChange}>
        <SwitchPrimitives.Root
          className={cn(
            "peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent shadow-xs transition-all duration-control ease-snappy outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-4.5 data-[size=default]:w-8 data-[size=sm]:h-3.5 data-[size=sm]:w-6 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-unchecked:bg-control dark:data-unchecked:bg-control/80 data-disabled:cursor-not-allowed data-disabled:opacity-50",
            className,
          )}
          data-size={size}
          data-slot="switch"
          {...props}
        >
          <SwitchPrimitives.Thumb
            className="pointer-events-none block rounded-full bg-background ring-0 transition-transform duration-control-indicator ease-spring group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-3.5 group-data-[size=sm]/switch:data-checked:translate-x-2.5 rtl:group-data-[size=default]/switch:data-checked:-translate-x-3.5 rtl:group-data-[size=sm]/switch:data-checked:-translate-x-2.5 dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 rtl:group-data-[size=default]/switch:data-unchecked:translate-x-0 rtl:group-data-[size=sm]/switch:data-unchecked:translate-x-0 dark:data-unchecked:bg-foreground"
            data-slot="switch-thumb"
          />
        </SwitchPrimitives.Root>
      </KeepsHeldValue>
    </RefusedFocus>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Switch };
export type { SwitchProps };
