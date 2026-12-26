import type { ComponentProps, JSX } from "react";
import { useCallback, useMemo } from "react";

import { useAnimatedValue } from "#hooks/use-animated-value";
import { getPercentage } from "#lib/percentage";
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
   * What the ring measures, such as `Upload`; a screen reader reads it as the name.
   *
   * @defaultValue `"Progress"`
   */
  "aria-label"?: string | undefined;

  /**
   * The `id` of the text on the page that names the ring, in place of `aria-label`.
   */
  "aria-labelledby"?: string | undefined;

  /**
   * Whether the ring and the number move to a new value, instead of jumping to it.
   *
   * @defaultValue true
   */
  animated?: boolean;

  /**
   * How many milliseconds that move takes.
   *
   * @defaultValue 1000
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
   * @param value - Current value of the component, `0` while it is `null`
   * @returns React element to display in the center of the circle
   */
  renderLabel?: ({ value }: { value: number }) => JSX.Element;

  /**
   * `meter` for a level, such as how full a disk is, in place of work that comes to an end. While `value` is `null` the
   * ring stays a `progressbar`, since a meter always has a value.
   *
   * @defaultValue `"progressbar"`
   */
  role?: "meter" | "progressbar";

  /**
   * Whether the center shows the value, as a percentage or as `formatValue` writes it. A `null` value shows nothing.
   *
   * @defaultValue false
   */
  showValue?: boolean;

  /**
   * `sm` is 32 pixels wide, `md` 48, `lg` 64, `xl` 96 and `2xl` 128. The text in the center follows.
   *
   * @defaultValue `"md"`
   */
  size?: ProgressCircleVariants["size"];

  /**
   * Custom size in pixels
   * When provided, this value overrides the size variant option
   */
  sizeInPixels?: number;

  /**
   * The width of the ring in pixels, in place of the one `thickness` gives.
   */
  strokeWidth?: number;

  /**
   * How thick the ring is for its size.
   *
   * @defaultValue `"regular"`
   */
  thickness?: ProgressCircleVariants["thickness"];

  /**
   * How far the work has come, from `min` to `max`; `null` when nobody knows.
   *
   * @defaultValue 0
   */
  value?: number | null;

  /**
   * `destructive` colors the ring and its track with the destructive color.
   *
   * @defaultValue `"default"`
   */
  variant?: ProgressCircleVariants["variant"];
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
  role = "progressbar",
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

  const shouldShowLabel = (showValue && value !== null) || Boolean(renderLabel);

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
          role={value === null ? "progressbar" : role}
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
