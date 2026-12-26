import { ChevronDownIcon, ChevronUpIcon, MinusIcon, PlusIcon } from "lucide-react";
import type { ComponentProps, JSX, ReactNode } from "react";

import { Button } from "#components/button";
import { Spinner } from "#components/spinner";
import { cn } from "#lib/utils";
import * as InputNumberPrimitive from "#primitives/input-number";

// ── Component: InputNumber ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type InputNumberProps = ComponentProps<typeof InputNumberPrimitive.Root>;

/**
 * The container that owns the numeric state (value, min, max, step, formatting).
 * Compose an {@link InputNumberField} with an {@link InputNumberStepper}, or with
 * {@link InputNumberDecrement} / {@link InputNumberIncrement} flanking the field.
 *
 * @since 0.3.16-canary.0
 */
function InputNumber({
  className,
  decrementLabel = "Decrement",
  incrementLabel = "Increment",
  prefix,
  spinner,
  suffix,
  ...props
}: InputNumberProps): JSX.Element {
  return (
    <InputNumberPrimitive.Root
      className={cn(
        "group/input-number relative flex h-8 w-full min-w-0 items-center rounded-lg bg-transparent text-base inset-ring inset-ring-control transition-[color,box-shadow] not-has-[input:disabled]:shadow-xs has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 has-aria-invalid:inset-ring-destructive has-[input:disabled]:bg-input/50 has-[input:disabled]:opacity-50 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-solid md:text-sm dark:bg-input/30 dark:has-aria-invalid:ring-destructive/40 dark:has-aria-invalid:inset-ring-destructive/50 dark:has-[input:disabled]:bg-input/80 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      data-slot="input-number"
      decrementLabel={decrementLabel}
      incrementLabel={incrementLabel}
      prefix={<InputNumberAffix>{prefix}</InputNumberAffix>}
      spinner={<InputNumberAffix>{spinner ?? <Spinner />}</InputNumberAffix>}
      suffix={<InputNumberAffix>{suffix}</InputNumberAffix>}
      {...props}
    />
  );
}

// ── Component: InputNumberAffix ──────────────────────────────────────────────────────────────────────────────────────

/**
 * The prefix, the suffix or the spinner, kept as far from the border as the field keeps its number.
 */
function InputNumberAffix({ children, ...props }: ComponentProps<"div">): ReactNode {
  // Without anything to show, it would leave its padding behind.
  if (!children) {
    return children;
  }

  return (
    <div className="flex shrink-0 items-center first:ps-2.5 last:pe-2.5" data-slot="input-number-affix" {...props}>
      {children}
    </div>
  );
}

// ── Component: InputNumberField ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.5.0-canary.6
 */
type InputNumberFieldProps = ComponentProps<typeof InputNumberPrimitive.Field>;

/**
 * The editable numeric input.
 *
 * @since 0.5.0-canary.6
 */
function InputNumberField({ className, ...props }: InputNumberFieldProps): JSX.Element {
  return (
    <InputNumberPrimitive.Field
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect="off"
      className={cn(
        "h-full min-w-0 flex-1 bg-transparent px-2.5 py-1 tabular-nums outline-hidden selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground first:rounded-s-[inherit] last:rounded-e-[inherit] disabled:pointer-events-none disabled:cursor-not-allowed",
        className,
      )}
      data-slot="input-number-field"
      spellCheck="false"
      {...props}
    />
  );
}

// ── Component: InputNumberStepper ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.5.0-canary.6
 */
type InputNumberStepperProps = Omit<ComponentProps<"div">, "children">;

/**
 * A stacked chevron column with the increment and decrement controls — the default
 * stepper layout. Place it after the field.
 *
 * @since 0.5.0-canary.6
 */
function InputNumberStepper({ className, ...props }: InputNumberStepperProps): JSX.Element {
  return (
    <div
      className={cn(
        "grid h-full w-8 shrink-0 grid-rows-2 border-s border-s-input transition-colors group-has-aria-invalid/input-number:border-s-destructive first:rounded-s-[inherit] last:rounded-e-[inherit] dark:group-has-aria-invalid/input-number:border-s-destructive/50 group-has-aria-invalid/input-number:*:[button]:focus-visible:bg-destructive/20 dark:group-has-aria-invalid/input-number:*:[button]:focus-visible:bg-destructive/40",
        className,
      )}
      data-slot="input-number-stepper"
      {...props}
    >
      {/* Half the height of a field is too small to press, so an area in each button sticks out of the field. It is an
          element, because axe sees no pseudo-element and would report the button. */}
      <InputNumberPrimitive.IncrementButton asChild data-slot="input-number-increment">
        <Button
          className="relative h-full min-w-0 touch-manipulation rounded-none rounded-t-[inherit] px-0 text-muted-foreground focus-visible:-outline-offset-2 aria-disabled:opacity-50"
          variant="ghost"
        >
          <ChevronUpIcon className="size-3.5" />
          <span className="absolute -inset-x-px -bottom-px h-6" />
        </Button>
      </InputNumberPrimitive.IncrementButton>

      <InputNumberPrimitive.DecrementButton asChild data-slot="input-number-decrement">
        <Button
          className="relative h-full min-w-0 touch-manipulation rounded-none rounded-b-[inherit] px-0 text-muted-foreground focus-visible:-outline-offset-2 aria-disabled:opacity-50"
          variant="ghost"
        >
          <ChevronDownIcon className="size-3.5" />
          <span className="absolute -inset-x-px -top-px h-6" />
        </Button>
      </InputNumberPrimitive.DecrementButton>
    </div>
  );
}

// ── Component: InputNumberIncrement ──────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.5.0-canary.6
 */
type InputNumberIncrementProps = Omit<ComponentProps<typeof InputNumberPrimitive.IncrementButton>, "asChild">;

/**
 * A standalone increment button for the split layout. Defaults to a plus icon;
 * pass children to override.
 *
 * @since 0.5.0-canary.6
 */
function InputNumberIncrement({ children, className, ...props }: InputNumberIncrementProps): JSX.Element {
  return (
    <InputNumberPrimitive.IncrementButton asChild data-slot="input-number-increment" {...props}>
      <Button
        className={cn(
          "h-full w-8 shrink-0 touch-manipulation rounded-none rounded-e-[inherit] border-s border-s-input text-muted-foreground group-has-aria-invalid/input-number:border-s-destructive focus-visible:-outline-offset-2 group-has-aria-invalid/input-number:focus-visible:bg-destructive/20 aria-disabled:opacity-50 dark:group-has-aria-invalid/input-number:border-s-destructive/50 dark:group-has-aria-invalid/input-number:focus-visible:bg-destructive/40",
          className,
        )}
        variant="ghost"
      >
        {children ?? <PlusIcon />}
      </Button>
    </InputNumberPrimitive.IncrementButton>
  );
}

// ── Component: InputNumberDecrement ──────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.5.0-canary.6
 */
type InputNumberDecrementProps = Omit<ComponentProps<typeof InputNumberPrimitive.DecrementButton>, "asChild">;

/**
 * A standalone decrement button for the split layout. Defaults to a minus icon;
 * pass children to override.
 *
 * @since 0.5.0-canary.6
 */
function InputNumberDecrement({ children, className, ...props }: InputNumberDecrementProps): JSX.Element {
  return (
    <InputNumberPrimitive.DecrementButton asChild data-slot="input-number-decrement" {...props}>
      <Button
        className={cn(
          "h-full w-8 shrink-0 touch-manipulation rounded-none rounded-s-[inherit] border-e border-e-input text-muted-foreground group-has-aria-invalid/input-number:border-e-destructive focus-visible:-outline-offset-2 group-has-aria-invalid/input-number:focus-visible:bg-destructive/20 aria-disabled:opacity-50 dark:group-has-aria-invalid/input-number:border-e-destructive/50 dark:group-has-aria-invalid/input-number:focus-visible:bg-destructive/40",
          className,
        )}
        variant="ghost"
      >
        {children ?? <MinusIcon />}
      </Button>
    </InputNumberPrimitive.DecrementButton>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { InputNumber, InputNumberDecrement, InputNumberField, InputNumberIncrement, InputNumberStepper };
export type {
  InputNumberDecrementProps,
  InputNumberFieldProps,
  InputNumberIncrementProps,
  InputNumberProps,
  InputNumberStepperProps,
};
