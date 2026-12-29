import * as SliderPrimitive from "radix-ui/slider";
import type { ComponentProps, JSX } from "react";

import { KeepsHeldValue } from "#lib/held-value";
import { KeepsPressedThumb, ThumbButton } from "#lib/slider-thumb";
import { cn } from "#lib/utils";

// ── Component: Slider ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface SliderProps extends ComponentProps<typeof SliderPrimitive.Root> {
  /**
   * The values at first, one for each thumb, when `value` does not decide them. Without it, one thumb sits at `min`.
   */
  defaultValue?: ComponentProps<typeof SliderPrimitive.Root>["defaultValue"];
  /**
   * The highest value.
   *
   * @defaultValue 100
   */
  max?: ComponentProps<typeof SliderPrimitive.Root>["max"];
  /**
   * The lowest value.
   *
   * @defaultValue 0
   */
  min?: ComponentProps<typeof SliderPrimitive.Root>["min"];
  /**
   * Called with all the values each time one of them changes, many times in a drag.
   */
  onValueChange?: ComponentProps<typeof SliderPrimitive.Root>["onValueChange"];
  /**
   * Called with the values when a drag ends or a key changes them: the place to save or to fetch.
   */
  onValueCommit?: ComponentProps<typeof SliderPrimitive.Root>["onValueCommit"];
  /**
   * The distance between two values a thumb can stop at.
   *
   * @defaultValue 1
   */
  step?: ComponentProps<typeof SliderPrimitive.Root>["step"];
  /**
   * The thumbs' values, a number for each thumb, for an app that keeps them itself.
   */
  value?: ComponentProps<typeof SliderPrimitive.Root>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function Slider({
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  className,
  defaultValue,
  id,
  max = 100,
  min = 0,
  onValueChange,
  value,
  ...props
}: SliderProps): JSX.Element {
  // With no value given, Radix holds a single one at `min`.
  const thumbCount = (value ?? defaultValue ?? [min]).length;
  const labelProps = {
    "aria-describedby": ariaDescribedby,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    id,
  };
  // Radix names each thumb of a set but not a lone one, and the root has no role for a name or an error to land on.
  const isSet = thumbCount !== 1;

  return (
    <KeepsHeldValue value={value} onValueChange={onValueChange}>
      <KeepsPressedThumb>
        <SliderPrimitive.Root
          className={cn(
            "group/slider relative flex w-full touch-none items-center select-none data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col data-disabled:opacity-50",
            className,
          )}
          aria-invalid={ariaInvalid}
          data-slot="slider"
          max={max}
          min={min}
          role={isSet ? "group" : undefined}
          {...(isSet ? labelProps : {})}
          {...(defaultValue === undefined ? {} : { defaultValue })}
          {...(value === undefined ? {} : { value })}
          {...props}
        >
          <SliderPrimitive.Track
            className="relative grow overflow-hidden rounded-full bg-muted data-horizontal:h-1 data-horizontal:w-full data-vertical:h-full data-vertical:w-1"
            data-slot="slider-track"
          >
            <SliderPrimitive.Range
              className="absolute bg-primary select-none data-horizontal:h-full data-vertical:w-full"
              data-slot="slider-range"
            />
          </SliderPrimitive.Track>
          {Array.from({ length: thumbCount }, (_, index) => (
            <SliderPrimitive.Thumb
              key={index}
              asChild
              className="relative block size-3 shrink-0 cursor-[inherit] rounded-full border border-ring bg-white shadow-sm ring-ring/50 transition-[color,box-shadow] select-none group-aria-invalid/slider:border-destructive group-aria-invalid/slider:ring-3 group-aria-invalid/slider:ring-destructive/20 after:absolute after:-inset-2 hover:ring-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:ring-3 dark:group-aria-invalid/slider:border-destructive/50 dark:group-aria-invalid/slider:ring-destructive/40"
              data-slot="slider-thumb"
              {...(isSet ? {} : { ...labelProps, "aria-invalid": ariaInvalid })}
            >
              <ThumbButton disabled={props.disabled} />
            </SliderPrimitive.Thumb>
          ))}
        </SliderPrimitive.Root>
      </KeepsPressedThumb>
    </KeepsHeldValue>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Slider };
export type { SliderProps };
