import { composeEventHandlers } from "radix-ui/internal";
import { Context } from "radix-ui/internal";
import { useControllableState } from "radix-ui/internal";
import type {
  AriaAttributes,
  ComponentProps,
  InputEventHandler,
  JSX,
  KeyboardEvent,
  KeyboardEventHandler,
  MouseEventHandler,
  PointerEventHandler,
  RefObject,
} from "react";
import { useCallback, useEffect, useMemo, useRef } from "react";

import type { NumberReader } from "#lib/number-reader";
import { createNumberReader } from "#lib/number-reader";
import * as InputPrimitive from "#primitives/input";
import { createInputScope } from "#primitives/input";

// ── Context: InputNumber ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The name of the InputNumber component constant.
 */
const NUMBER_INPUT_NAME = "InputNumber";

/**
 * Props that include an optional scope for the InputNumber component.
 *
 * @remarks A type alias, since an interface cannot extend the type parameter `P` it scopes.
 */
type ScopedProps<P> = P & {
  /**
   * Optional scope for the InputNumber component context
   */
  __scopeInputNumber?: Context.Scope;
};

const [createInputNumberContext, createScope] = Context.createContextScope(NUMBER_INPUT_NAME, [createInputScope]);
/**
 * @since 0.18.0
 */
const createInputNumberScope: Context.CreateScope = createScope;
const useInputScope = createInputScope();

/**
 * What the component last wrote into the field: a text, and the number behind it, which the text may round.
 */
interface WrittenNumber {
  /**
   * The text, or `undefined` once someone has typed
   */
  text: string | undefined;

  /**
   * The exact number behind the text
   */
  value: number | undefined;
}

/**
 * Context value for the InputNumber component.
 */
interface InputNumberContextValue {
  /**
   * Formatting options for displaying the number value
   */
  formatOptions: Intl.NumberFormatOptions;

  /**
   * Function to format a number value as a string
   */
  formatValue: (value?: number) => string;

  /**
   * Reference to the input element
   */
  inputRef: RefObject<HTMLInputElement | null>;

  /**
   * Reader of the text that the format writes
   */
  numberReader: NumberReader;

  /**
   * Handler for when the value changes
   */
  onChange: (value?: number) => void;

  /**
   * Handler to take what someone typed as the value
   */
  onCommit: () => void;

  /**
   * Handler to decrement the value
   */
  onDecrement: () => void;

  /**
   * Handler to decrement the value to the minimum allowed
   */
  onDecrementToMin: () => void;

  /**
   * Handler to increment the value
   */
  onIncrement: () => void;

  /**
   * Handler to increment the value to the maximum allowed
   */
  onIncrementToMax: () => void;

  /**
   * Function to parse a value into a number
   */
  parseValue: (value: number | ReadonlyArray<string> | string | undefined) => number;

  /**
   * Function to write a value into the field
   */
  writeValue: (value?: number) => void;

  /**
   * Reference to what was last written into the field
   */
  writtenRef: RefObject<WrittenNumber>;

  /**
   * Accessible label for the decrement button
   */
  decrementLabel?: string | undefined;

  /**
   * Initial value used when the input is uncontrolled
   */
  defaultValue?: number | undefined;

  /**
   * Ids of the elements that describe the input
   */
  describedBy?: string | undefined;

  /**
   * Whether the input is disabled
   */
  disabled?: boolean | undefined;

  /**
   * Unique identifier for the input
   */
  id?: string | undefined;

  /**
   * Accessible label for the increment button
   */
  incrementLabel?: string | undefined;

  /**
   * Whether the input is in error
   */
  invalid?: AriaAttributes["aria-invalid"];

  /**
   * Maximum allowed value
   */
  max?: number | undefined;

  /**
   * Minimum allowed value
   */
  min?: number | undefined;

  /**
   * Whether the input is read-only
   */
  readOnly?: boolean | undefined;

  /**
   * Step value for increments/decrements
   */
  step?: number;

  /**
   * Current value of the input
   */
  value?: number | undefined;
}

const [InputNumberContextProvider, useInputNumberContext] =
  createInputNumberContext<InputNumberContextValue>(NUMBER_INPUT_NAME);

// ── Component: InputNumber ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * Props for the main InputNumber component.
 *
 * @since 0.3.16-canary.0
 */
interface InputNumberProps extends ComponentProps<typeof InputPrimitive.Root> {
  /**
   * The ids of the texts that describe the field, such as a hint and an error.
   */
  "aria-describedby"?: AriaAttributes["aria-describedby"];

  /**
   * Whether the number is wrong: the field reports it, and the whole control turns the destructive color.
   */
  "aria-invalid"?: AriaAttributes["aria-invalid"];

  /**
   * The accessible name of the button that lowers the value.
   *
   * @defaultValue `"Decrement"`
   */
  decrementLabel?: string;

  /**
   * The number at first, when `value` does not decide it.
   */
  defaultValue?: number;

  /**
   * How `Intl.NumberFormat` writes the number: as a currency, with a unit, or as a percentage of a fraction. Without
   * it, a plain decimal.
   */
  formatOptions?: Intl.NumberFormatOptions;

  /**
   * Unique identifier for the input
   */
  id?: string;

  /**
   * The accessible name of the button that raises the value.
   *
   * @defaultValue `"Increment"`
   */
  incrementLabel?: string;

  /**
   * The language the number is written and read in; set it, so the server and the browser write the same. Without it,
   * the runtime's own.
   */
  locale?: string;

  /**
   * The highest number.
   */
  max?: number;

  /**
   * The lowest number.
   */
  min?: number;

  /**
   * Called with the number, or `undefined` for an empty field: on Enter, on each step, and when the focus leaves a
   * field someone changed.
   */
  onChange?: (value?: number) => void;

  /**
   * How far a step button, an arrow key or the mouse wheel moves the number.
   *
   * @defaultValue 1
   */
  step?: number;

  /**
   * The number, for an app that keeps it itself.
   */
  value?: number;
}

/**
 * @since 0.3.16-canary.0
 */
function InputNumber(numberInputProps: ScopedProps<InputNumberProps>): JSX.Element {
  const {
    __scopeInputNumber,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    decrementLabel,
    defaultValue,
    formatOptions = { minimumFractionDigits: 0, style: "decimal" },
    id,
    incrementLabel,
    locale,
    max,
    min,
    onChange,
    step = 1,
    value: valueProperty,
    ...props
  } = numberInputProps;

  /**
   * Context.Scope for the input component
   */
  const inputScope = useInputScope(__scopeInputNumber);

  /**
   * Reference to the input element
   */
  const inputRef = useRef<HTMLInputElement>(null);

  /**
   * Controlled or uncontrolled value state
   */
  const [value, setValue] = useControllableState<number | undefined>({
    defaultProp: defaultValue,
    prop: valueProperty,
    ...(onChange === undefined ? {} : { onChange }),
  });

  /**
   * What was last written into the field, so that a number nobody typed is never read back from its rounded text
   */
  const writtenRef = useRef<WrittenNumber>({ text: undefined, value: undefined });

  // Stable reference so an inline `formatOptions` literal doesn't churn the format callbacks every render.
  const formatOptionsKey = JSON.stringify(formatOptions);
  const stableFormatOptions = useMemo<Intl.NumberFormatOptions>(
    () => JSON.parse(formatOptionsKey) as Intl.NumberFormatOptions,
    [formatOptionsKey],
  );

  /**
   * Format that writes the text in the field, and the reader that turns such a text into a number again
   */
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale, stableFormatOptions), [locale, stableFormatOptions]);
  const numberReader = useMemo(() => createNumberReader(numberFormat), [numberFormat]);

  /**
   * Formats a number value into a string representation
   * @param inputValue - The number to format
   * @returns A formatted string representation of the number
   */
  const formatValue = useCallback(
    (inputValue?: number): string => {
      if (inputValue === undefined || Number.isNaN(inputValue)) {
        return "";
      }

      return numberFormat.format(inputValue);
    },
    [numberFormat],
  );

  /**
   * Parses a string or number input into a normalized number value
   * @param inputValue - The value to parse
   * @returns The parsed number value, clamped between min and max
   */
  const parseValue = useCallback(
    (inputValue: number | ReadonlyArray<string> | string | undefined): number => {
      if (typeof inputValue === "number") {
        return clamp(inputValue, min, max);
      }

      return typeof inputValue === "string" ? clamp(numberReader.read(inputValue), min, max) : Number.NaN;
    },
    [max, min, numberReader],
  );

  /**
   * Writes a value into the field and remembers it
   * @param nextValue - The value to write
   */
  const writeValue = useCallback(
    (nextValue?: number): void => {
      const inputElement = inputRef.current;

      if (!inputElement) {
        return;
      }

      const text = formatValue(nextValue);

      inputElement.value = text;
      writtenRef.current = { text, value: nextValue };
    },
    [formatValue],
  );

  /**
   * Takes what someone typed as the value, and does nothing if nobody typed
   */
  const handleCommit = useCallback(() => {
    const inputElement = inputRef.current;

    if (!inputElement || inputElement.value === writtenRef.current.text) {
      return;
    }

    const typedValue = parseValue(inputElement.value);
    const newValue = Number.isNaN(typedValue) ? undefined : typedValue;

    writeValue(newValue);
    setValue(newValue);
  }, [parseValue, setValue, writeValue]);

  /**
   * Changes the current value based on a provided operation
   * @param operation - Function that takes the current value and returns a new value
   */
  const changeNumberValue = useCallback(
    (operation: (number: number) => number) => {
      const inputElement = inputRef.current;

      if (!inputElement || props.disabled || props.readOnly) {
        return;
      }

      const { text, value: writtenValue } = writtenRef.current;
      const parsedValue = parseValue(inputElement.value === text ? writtenValue : inputElement.value);
      const currentValue = Number.isNaN(parsedValue) ? 0 : parsedValue;
      const newValue = clamp(operation(currentValue), min, max);

      writeValue(newValue);
      setValue(newValue);
    },
    [props.disabled, max, min, parseValue, props.readOnly, setValue, writeValue],
  );

  /**
   * Increments the current value by the step amount
   */
  const handleIncrement = useCallback(() => {
    changeNumberValue((number) => addStep(number, step));
  }, [changeNumberValue, step]);

  /**
   * Decrements the current value by the step amount
   */
  const handleDecrement = useCallback(() => {
    changeNumberValue((number) => addStep(number, -step));
  }, [changeNumberValue, step]);

  /**
   * Sets the value to the maximum allowed
   */
  const handleIncrementToMax = useCallback(() => {
    changeNumberValue((number) => max ?? addStep(number, step));
  }, [changeNumberValue, max, step]);

  /**
   * Sets the value to the minimum allowed
   */
  const handleDecrementToMin = useCallback(() => {
    changeNumberValue((number) => min ?? addStep(number, -step));
  }, [changeNumberValue, min, step]);

  return (
    <InputNumberContextProvider
      decrementLabel={decrementLabel}
      defaultValue={defaultValue}
      describedBy={describedBy}
      disabled={props.disabled}
      formatOptions={stableFormatOptions}
      formatValue={formatValue}
      id={id}
      incrementLabel={incrementLabel}
      inputRef={inputRef}
      invalid={invalid}
      max={max}
      min={min}
      numberReader={numberReader}
      parseValue={parseValue}
      readOnly={props.readOnly}
      scope={__scopeInputNumber}
      value={value}
      writeValue={writeValue}
      writtenRef={writtenRef}
      onChange={setValue}
      onCommit={handleCommit}
      onDecrement={handleDecrement}
      onDecrementToMin={handleDecrementToMin}
      onIncrement={handleIncrement}
      onIncrementToMax={handleIncrementToMax}
    >
      <InputPrimitive.Root {...inputScope} {...props} />
    </InputNumberContextProvider>
  );
}

// ── Component: InputNumberField ──────────────────────────────────────────────────────────────────────────────────────

/**
 * The name of the InputNumberField component constant.
 */
const NUMBER_INPUT_FIELD_NAME = "InputNumberField";

/**
 * Defines the props for the `InputNumberField` component.
 *
 * @since 0.3.16-canary.0
 */
type InputNumberFieldProps = Omit<
  ComponentProps<typeof InputPrimitive.Field>,
  "defaultValue" | "disabled" | "id" | "max" | "min" | "onChange" | "prefix" | "readOnly" | "step" | "value"
>;

/**
 * @since 0.3.16-canary.0
 */
function InputNumberField({
  __scopeInputNumber,
  onBlur,
  onInput,
  onKeyDown,
  ...props
}: ScopedProps<InputNumberFieldProps>): JSX.Element {
  // Retrieve input number context and input scope
  const inputScope = useInputScope(__scopeInputNumber);
  const {
    defaultValue,
    describedBy,
    disabled,
    formatValue,
    id,
    inputRef,
    invalid,
    max,
    min,
    numberReader,
    onChange,
    onCommit,
    onDecrement,
    onDecrementToMin,
    onIncrement,
    onIncrementToMax,
    parseValue,
    readOnly,
    step,
    value,
    writeValue,
    writtenRef,
  } = useInputNumberContext(NUMBER_INPUT_FIELD_NAME, __scopeInputNumber);

  /**
   * Notes that someone typed, which the text alone does not show when they typed what was there.
   */
  const handleInput = useCallback<InputEventHandler<HTMLInputElement>>(
    (event) => {
      onInput?.(event);
      writtenRef.current = { text: undefined, value: undefined };
    },
    [onInput, writtenRef],
  );

  /**
   * Handles keydown events to increment, decrement, or perform other actions.
   *
   * @param event - The keyboard event triggered by key presses.
   */
  const handleKeyDown = useCallback<KeyboardEventHandler<HTMLInputElement>>(
    (event) => {
      switch (event.key) {
        case "ArrowUp": {
          onIncrement();
          event.preventDefault();
          break;
        }

        case "PageUp": {
          onIncrementToMax();
          event.preventDefault();
          break;
        }

        case "ArrowDown": {
          onDecrement();
          event.preventDefault();
          break;
        }

        case "PageDown": {
          onDecrementToMin();
          event.preventDefault();
          break;
        }

        default: {
          break;
        }
      }
    },
    [onIncrement, onIncrementToMax, onDecrement, onDecrementToMin],
  );

  /**
   * Prevents invalid keyboard input for the numeric input field.
   *
   * @param event - The keyboard event to handle.
   */
  const handleKeyDownPrevent = useCallback<KeyboardEventHandler<HTMLInputElement>>(
    (event) => {
      switch (event.key) {
        case "ArrowUp":

        case "ArrowDown":

        case "ArrowLeft":

        case "ArrowRight":

        case "PageUp":

        case "PageDown":

        case "Tab":

        case "Escape":

        case "Enter":

        case "Backspace":

        case "Delete":

        case "Home":

        case "End": {
          return;
        }

        default: {
          if (isShortcutKey(event) || isFunctionKey(event.key)) {
            return;
          }

          const { selectionEnd, selectionStart, value: text } = event.currentTarget;
          const before = text.slice(0, selectionStart ?? text.length);
          const after = text.slice(selectionEnd ?? text.length);

          if (!numberReader.canType(event.key, before, after)) {
            event.preventDefault();
          }
        }
      }
    },
    [numberReader],
  );

  /**
   * Handles the Enter key to format the value of the input.
   *
   * @param event - The keyboard event triggered by pressing Enter.
   */
  const handleKeyDownEnter = useCallback<KeyboardEventHandler<HTMLInputElement>>(
    (event) => {
      if (event.key === "Enter") {
        onCommit();
      }
    },
    [onCommit],
  );

  /**
   * Creates a combined keydown event handler that processes keyboard events in sequence.
   *
   * The handler chain executes in the following order:
   * 1. User-provided onKeyDown handler (if any)
   * 2. handleKeyDownPrevent - Prevents input that no formatted number holds
   * 3. handleKeyDown - Handles arrow keys and page up/down for value adjustments
   * 4. handleKeyDownEnter - Handles Enter key press to format and update the value
   *
   * @returns A composed event handler function for the onKeyDown event
   */
  const combinedKeyDownHandler = useCallback<KeyboardEventHandler<HTMLInputElement>>(
    (event) => {
      composeEventHandlers(onKeyDown, chain(handleKeyDownPrevent, handleKeyDown, handleKeyDownEnter))(event);
    },
    [onKeyDown, handleKeyDown, handleKeyDownEnter, handleKeyDownPrevent],
  );

  /**
   * Adds a listener to handle wheel events for incrementing or decrementing the value.
   */
  useEffect(() => {
    const handleWheel = (event: WheelEvent): void => {
      const inputElement = inputRef.current;

      if (!inputElement || disabled || readOnly || document.activeElement !== inputElement) {
        return;
      }

      // A sideways swipe scrolls, and a pinch, which arrives as a wheel move with Control held, zooms.
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
        return;
      }

      event.preventDefault();

      // Match native number inputs: scroll up increases, scroll down decreases.
      if (event.deltaY < 0) {
        onIncrement();
      } else {
        onDecrement();
      }
    };

    const inputElement = inputRef.current;

    inputElement?.addEventListener("wheel", handleWheel);

    return (): void => {
      inputElement?.removeEventListener("wheel", handleWheel);
    };
  }, [onIncrement, onDecrement, inputRef, disabled, readOnly]);

  /**
   * Updates the input field's value when it changes in the context, unless someone is typing.
   */
  useEffect(() => {
    const inputElement = inputRef.current;

    if (!inputElement) {
      return;
    }

    // Until something is written, the text nobody typed is the one React rendered.
    const isUntouched = [writtenRef.current.text, inputElement.defaultValue].includes(inputElement.value);

    if (isUntouched || inputElement !== document.activeElement) {
      writeValue(value);
    }
  }, [inputRef, value, writeValue, writtenRef]);

  /**
   * Adds a listener to handle form reset events by clearing the input value.
   */
  useEffect(() => {
    const inputElement = inputRef.current;

    if (!inputElement) {
      return;
    }

    const handleReset = (): void => {
      // Drops what was typed, as the browser is about to.
      writeValue(value);
      onChange(defaultValue === undefined ? undefined : parseValue(defaultValue));
    };

    const form = inputElement.form;

    form?.addEventListener("reset", handleReset);

    return (): void => {
      form?.removeEventListener("reset", handleReset);
    };
  }, [defaultValue, inputRef, onChange, parseValue, value, writeValue]);

  const hasValue = value !== undefined && !Number.isNaN(value);

  return (
    <InputPrimitive.Field
      ref={inputRef}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      aria-valuemax={max}
      aria-valuemin={min}
      aria-valuenow={hasValue ? value : undefined}
      aria-valuetext={hasValue ? formatValue(value) : undefined}
      defaultValue={formatValue(value)}
      disabled={disabled}
      id={id}
      inputMode="decimal"
      max={max}
      min={min}
      readOnly={readOnly}
      role="spinbutton"
      step={step}
      onBlur={composeEventHandlers(onBlur, onCommit)}
      onInput={handleInput}
      onKeyDown={combinedKeyDownHandler}
      {...inputScope}
      {...props}
    />
  );
}

// ── Component: NumberStepperButton ───────────────────────────────────────────────────────────────────────────────────

/**
 * The name of the NumberStepperButton component constant.
 */
const NUMBER_STEPPER_BUTTON_NAME = "NumberStepperButton";

/**
 * Props for the NumberStepperButton component.
 */
interface NumberStepperButtonProps extends ComponentProps<"button"> {
  /**
   * The operation to perform when the button is pressed.
   * - `'increment'`: Increases the value.
   * - `'decrement'`: Decreases the value.
   */
  operation: "decrement" | "increment";
}

function NumberStepperButton({
  __scopeInputNumber,
  operation,
  ...props
}: ScopedProps<NumberStepperButtonProps>): JSX.Element {
  // Destructures relevant context values for the button functionality.
  const { decrementLabel, disabled, id, incrementLabel, max, min, onDecrement, onIncrement, value } =
    useInputNumberContext(NUMBER_STEPPER_BUTTON_NAME, __scopeInputNumber);

  const isDisabled = useMemo(() => {
    if (disabled) {
      return true;
    }

    // Only the button that would push past a bound is disabled — the opposite one must stay usable.
    if (operation === "increment") {
      return max !== undefined && value !== undefined && value >= max;
    }

    return min !== undefined && value !== undefined && value <= min;
  }, [operation, min, max, value, disabled]);

  /**
   * Ref to store a timeout ID for managing repeated button actions.
   */
  const timeoutIdRef = useRef<ReturnType<typeof setTimeout>>(null);

  /**
   * Starts a repeated action at a regular interval.
   * The action begins immediately and then continues with a delay.
   *
   * @param callback - The callback function to execute repeatedly.
   */
  const startActionInterval = useCallback((callback: () => void) => {
    // Time between repeated actions (in milliseconds).
    const interval = 100;

    // Function to perform the action and set the next interval.
    const repeatAction = (): void => {
      callback();
      timeoutIdRef.current = setTimeout(repeatAction, interval);
    };

    callback();
    timeoutIdRef.current = setTimeout(repeatAction, interval * 2);
  }, []);

  /**
   * Clears any ongoing action intervals.
   */
  const clearActionInterval = useCallback(() => {
    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
  }, []);

  // Stop repeating once the button hits its bound mid-hold (a disabled button never receives pointerup) and on unmount.
  useEffect(() => {
    if (isDisabled) {
      clearActionInterval();
    }

    return clearActionInterval;
  }, [isDisabled, clearActionInterval]);

  /**
   * Handles pointer down events and triggers the appropriate action
   * (`increment` or `decrement`).
   */
  const handlePointerDown = useCallback<PointerEventHandler<HTMLButtonElement>>(
    (event) => {
      // On macOS a click with Control held asks for the context menu, as the secondary button does.
      if (event.button !== 0 || event.ctrlKey) {
        return;
      }

      const action = operation === "increment" ? onIncrement : onDecrement;

      startActionInterval(action);
    },
    [onDecrement, onIncrement, operation, startActionInterval],
  );

  /**
   * Prevents the context menu from displaying when the button is right-clicked.
   *
   * @param event - The mouse event triggered by the right-click.
   */
  const handleContextMenu = useCallback<MouseEventHandler<HTMLButtonElement>>((event) => {
    event.preventDefault();
  }, []);

  /**
   * Handles keyboard events to support activation of the button using
   * keyboard navigation (Enter or Space).
   *
   * @param event - The keyboard event with the triggered key.
   */
  const handleKeyDown = useCallback<KeyboardEventHandler<HTMLButtonElement>>(
    (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();

        const action = operation === "increment" ? onIncrement : onDecrement;

        action();
      }
    },
    [onDecrement, onIncrement, operation],
  );

  return (
    <button
      aria-controls={id}
      aria-label={operation === "increment" ? incrementLabel : decrementLabel}
      disabled={isDisabled}
      type="button"
      onContextMenu={handleContextMenu}
      onKeyDown={handleKeyDown}
      onPointerCancel={clearActionInterval}
      onPointerDown={handlePointerDown}
      onPointerLeave={clearActionInterval}
      onPointerUp={clearActionInterval}
      {...props}
    />
  );
}

// ── Component: InputNumberIncrementButton ────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type InputNumberIncrementButtonProps = Omit<ComponentProps<typeof NumberStepperButton>, "operation">;

/**
 * @since 0.3.16-canary.0
 */
function InputNumberIncrementButton(props: InputNumberIncrementButtonProps): JSX.Element {
  return <NumberStepperButton operation="increment" {...props} />;
}

// ── Component: InputNumberDecrementButton ────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type InputNumberDecrementButtonProps = Omit<ComponentProps<typeof NumberStepperButton>, "operation">;

/**
 * @since 0.3.16-canary.0
 */
function InputNumberDecrementButton(props: InputNumberDecrementButtonProps): JSX.Element {
  return <NumberStepperButton operation="decrement" {...props} />;
}

// ── Utility Functions ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Chains multiple callbacks into a single function
 *
 * @param callbacks - Array of callback functions that will be executed in order
 * @returns A single function that executes all callbacks
 */
function chain<T extends Array<unknown>>(...callbacks: Array<(...args: T) => void>): (...args: T) => void {
  return (...args: T) => {
    for (const callback of callbacks) {
      callback(...args);
    }
  };
}

/**
 * Checks if a key press is a shortcut or a modifier rather than a character to type
 *
 * @remarks Shift alone types a character, as in `A` or `$`, so it only counts with a named key such as `Insert`.
 *
 * @param event - The keyboard event to check
 * @returns True if the browser or the system should have the key
 */
function isShortcutKey(event: KeyboardEvent<HTMLInputElement>): boolean {
  return event.ctrlKey || event.altKey || event.metaKey || (event.shiftKey && event.key.length > 1);
}

/**
 * Determines if a key is a function key (F1-F12)
 *
 * @param key - The key name to check
 * @returns True if the key is a function key
 */
function isFunctionKey(key: string): boolean {
  return key.startsWith("F") && key.length > 1;
}

/**
 * Clamps a numeric value between a minimum and maximum
 *
 * @param value - The value to clamp
 * @param min - The minimum allowed value (defaults to \-Infinity)
 * @param max - The maximum allowed value (defaults to Infinity)
 * @returns The clamped value
 */
function clamp(value: number, min = Number.NEGATIVE_INFINITY, max = Number.POSITIVE_INFINITY): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Adds a step to a value, with the decimals of both and without floating-point drift (e.g. `0.1 + 0.2`)
 *
 * @param value - The value to step from
 * @param step - The step to add, negative to step down
 * @returns The stepped value
 */
function addStep(value: number, step: number): number {
  const fractionDigits = Math.max(countFractionDigits(value), countFractionDigits(step));

  // `toFixed` takes no more digits than this.
  return Number((value + step).toFixed(Math.min(fractionDigits, 100)));
}

/**
 * Counts the decimals of a number, which JavaScript writes with an exponent when it is very small
 *
 * @param value - The number to look at
 * @returns The number of digits after the decimal point
 */
function countFractionDigits(value: number): number {
  // A double is only sure of this many digits: more of them are the drift of a sum someone else made.
  const [digits = "", exponent = "0"] = String(Number(value.toPrecision(15))).split("e");

  return Math.max(0, (digits.split(".")[1]?.length ?? 0) - Number(exponent));
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  createInputNumberScope,
  InputNumberDecrementButton as DecrementButton,
  InputNumberField as Field,
  InputNumberIncrementButton as IncrementButton,
  InputNumber,
  InputNumberDecrementButton,
  InputNumberField,
  InputNumberIncrementButton,
  InputNumber as Root,
};

export type {
  InputNumberDecrementButtonProps,
  InputNumberFieldProps,
  InputNumberIncrementButtonProps,
  InputNumberProps,
};
