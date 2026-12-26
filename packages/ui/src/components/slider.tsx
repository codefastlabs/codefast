import * as SliderPrimitive from "radix-ui/slider";
import type { ComponentProps, JSX } from "react";

import { cn } from "#lib/utils";

// ── Component: Slider ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type SliderProps = ComponentProps<typeof SliderPrimitive.Root>;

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
  max = 100,
  min = 0,
  value,
  ...props
}: SliderProps): JSX.Element {
  // With no value given, Radix holds a single one at `min`.
  const thumbCount = (value ?? defaultValue ?? [min]).length;
  const labelProps = {
    "aria-describedby": ariaDescribedby,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
  };
  // Radix names each thumb of a set but not a lone one, and the root has no role for a name or an error to land on.
  const isSet = thumbCount > 1;

  return (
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
          className="relative block size-3 shrink-0 rounded-full border border-ring bg-white shadow-sm ring-ring/50 transition-[color,box-shadow] select-none group-aria-invalid/slider:border-destructive group-aria-invalid/slider:ring-3 group-aria-invalid/slider:ring-destructive/20 after:absolute after:-inset-2 hover:ring-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:ring-3 disabled:pointer-events-none disabled:opacity-50 dark:group-aria-invalid/slider:border-destructive/50 dark:group-aria-invalid/slider:ring-destructive/40"
          data-slot="slider-thumb"
          {...(isSet ? {} : { ...labelProps, "aria-invalid": ariaInvalid })}
        />
      ))}
    </SliderPrimitive.Root>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Slider };
export type { SliderProps };
