import type { ComponentProps, JSX } from "react";
import { useCallback, useMemo } from "react";

import { useAnimatedValue } from "#hooks/use-animated-value";
import * as ProgressCirclePrimitive from "#primitives/progress-circle";
import type { ProgressCircleVariants } from "#variants/progress-circle";
import { progressCircleVariants } from "#variants/progress-circle";

// ── Component: ProgressCircle ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ProgressCircleProps
  extends Omit<ComponentProps<typeof ProgressCirclePrimitive.Provider>, "children" | "size">, ProgressCircleVariants {
  /**
   * Names the progressbar, "Progress" by default
   */
  "aria-label"?: string | undefined;

  /**
   * Names the progressbar by the id of an element
   */
  "aria-labelledby"?: string | undefined;

  /**
   * Enables animation effect when value changes
   */
  animated?: boolean;

  /**
   * Duration of the animation in milliseconds
   */
  animationDuration?: number;

  /**
   * CSS class to customize the entire component
   */
  className?: string;

  /**
   * CSS classes to customize specific parts of the component
   */
  classNames?: {
    /**
     * Class for the progress indicator
     */
    indicator?: string;

    /**
     * Class for the label in the center of the circle
     */
    label?: string;

    /**
     * Class for the root element of the component
     */
    root?: string;

    /**
     * Class for the SVG element
     */
    svg?: string;

    /**
     * Class for the circle track
     */
    track?: string;
  };

  /**
   * Custom function to render content in the center of the circle
   * @param value - Current value of the component
   * @returns React element to display in the center of the circle
   */
  renderLabel?: ({ value }: { value: number }) => JSX.Element;

  /**
   * Display the numeric value in the center of the circle
   */
  showValue?: boolean;

  /**
   * Custom size in pixels
   * When provided, this value overrides the size variant option
   */
  sizeInPixels?: number;
}

/**
 * @since 0.3.16-canary.0
 */
function ProgressCircle({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  animated = true,
  animationDuration = 1000,
  className,
  classNames,
  renderLabel,
  showValue = false,
  size,
  sizeInPixels,
  strokeWidth,
  thickness = "regular",
  value = 0,
  variant = "default",
  ...props
}: ProgressCircleProps): JSX.Element {
  const percentage = getPercentage(value ?? 0, props.min ?? 0, props.max ?? 100);
  const displayValue = useAnimatedValue(renderLabel ? value : percentage, animationDuration, animated);

  const actualSize = useMemo(() => sizeInPixels ?? getActualSize(size), [sizeInPixels, size]);

  const actualThickness = useMemo(
    () => strokeWidth ?? getStrokeWidth(thickness, actualSize),
    [strokeWidth, thickness, actualSize],
  );

  const slots = progressCircleVariants({ size, thickness, variant });

  const shouldShowLabel = showValue || Boolean(renderLabel);

  const labelContent = useCallback(() => {
    if (renderLabel) {
      return renderLabel({ value: displayValue });
    }

    // With `formatValue`, the primitive prints the same text it announces.
    return props.formatValue ? undefined : `${displayValue.toString()}%`;
  }, [renderLabel, displayValue, props.formatValue]);

  return (
    <ProgressCirclePrimitive.Provider size={actualSize} strokeWidth={actualThickness} value={value} {...props}>
      <ProgressCirclePrimitive.Root className={slots.root({ className: [className, classNames?.root] })}>
        <ProgressCirclePrimitive.SVG
          aria-labelledby={ariaLabelledby}
          className={slots.svg({ className: classNames?.svg })}
          {...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel })}
        >
          <ProgressCirclePrimitive.Track className={slots.track({ className: classNames?.track })} />
          <ProgressCirclePrimitive.Indicator
            className={slots.indicator({ className: classNames?.indicator })}
            style={{
              transitionDuration: `${(animated ? animationDuration : 0).toString()}ms`,
              transitionProperty: "stroke-dashoffset",
            }}
          />
        </ProgressCirclePrimitive.SVG>
        {shouldShowLabel ? (
          <ProgressCirclePrimitive.Value className={slots.label({ className: classNames?.label })}>
            {labelContent()}
          </ProgressCirclePrimitive.Value>
        ) : null}
      </ProgressCirclePrimitive.Root>
    </ProgressCirclePrimitive.Provider>
  );
}

ProgressCircle.displayName = "ProgressCircle";

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Maps size variants to actual pixel sizes
 */
const getActualSize = (size?: ProgressCircleVariants["size"]): number => {
  const sizeMap: Record<NonNullable<typeof size>, number> = {
    "2xl": 128,
    lg: 64,
    md: 48,
    sm: 32,
    xl: 96,
  };

  return size ? sizeMap[size] : 48;
};

/**
 * Converts a value to its share of the range, clamped, with a reversed range swapped as the primitive does
 */
const getPercentage = (value: number, min: number, max: number): number => {
  const lower = Math.min(min, max);
  const range = Math.max(min, max) - lower;

  return range > 0 ? Math.min(100, Math.max(0, ((value - lower) / range) * 100)) : 0;
};

/**
 * Calculates stroke width based on thickness variant and circle size
 */
const getStrokeWidth = (thickness: ProgressCircleVariants["thickness"], size: number): number => {
  const thicknessMap: Record<NonNullable<typeof thickness>, number> = {
    regular: Math.max(3, size * 0.05),
    thick: Math.max(4, size * 0.075),
    thin: Math.max(2, size * 0.025),
  };

  return thickness ? thicknessMap[thickness] : Math.max(3, size * 0.05);
};

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { ProgressCircle };
export type { ProgressCircleProps };
