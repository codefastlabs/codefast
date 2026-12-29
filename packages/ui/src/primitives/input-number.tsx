import { composeEventHandlers, Context, Primitive, useComposedRefs } from "radix-ui/internal";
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
import { useCallback, useEffect, useEffectEvent, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { useFormReset } from "#hooks/use-form-reset";
import { useFormValue } from "#hooks/use-form-value";
import { useLatest } from "#hooks/use-latest";
import type { NumberText } from "#lib/number-text";
import { createNumberText } from "#lib/number-text";
import type { WheelReader } from "#lib/wheel-reader";
import { createWheelReader } from "#lib/wheel-reader";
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
   * Whether someone has typed a separator since, which can be the decimal one of their language. They may also have
   * while the page loaded, before anything was written.
   */
  hasTypedSeparator: boolean;

  /**
   * The text, or `undefined` once someone has typed
   */
  text: string | undefined;

  /**
   * The exact number behind the text, which stays while someone types another one
   */
  value: number | undefined;
}

/**
 * A change that someone asked for.
 */
interface NumberChange {
  /**
   * The number to change to, or `undefined` for none
   */
  value: number | undefined;
}

/**
 * A step or a typed number that waits for the app to answer it.
 */
interface OpenChange {
  /**
   * The text that the form has heard of
   */
  heardText: string;

  /**
   * The number before the change
   */
  value: number | undefined;
}

/**
 * Context value for the InputNumber component.
 */
interface InputNumberContextValue {
  /**
   * Function to format a number value as a string
   */
  formatValue: (value?: number) => string;

  /**
   * Returns the number of a text as a form gets it
   */
  getFormValue: (text: string) => string;

  /**
   * Unique identifier for the input
   */
  id: string;

  /**
   * Reference to the input element
   */
  inputRef: RefObject<HTMLInputElement | null>;

  /**
   * The last change, a new object each time, which the app may have refused
   */
  lastChange: NumberChange;

  /**
   * Writer and reader of the text in the field
   */
  numberText: NumberText;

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
   * Handler to go back to the default value
   */
  onReset: () => void;

  /**
   * Reference to the change of someone that the app has not answered
   */
  openChangeRef: RefObject<OpenChange | undefined>;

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
   * Ids of the elements that describe the input
   */
  describedBy?: string | undefined;

  /**
   * Whether the input is disabled
   */
  disabled?: boolean | undefined;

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
   * The name under which a form gets the number
   */
  name?: string | undefined;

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
interface InputNumberProps extends Omit<ComponentProps<typeof InputPrimitive.Root>, "defaultValue" | "onChange"> {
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
   * How `Intl.NumberFormat` writes the number: as a currency, with a unit, or as a percentage of a fraction. A number
   * that someone types is rounded to the decimals it allows, and keeps them all when it sets no limit.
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
   * The lowest number. When it is below zero, a phone shows a keyboard with a minus sign and not its number pad.
   */
  min?: number;

  /**
   * The name under which a form gets the number, such as `1249.5` whatever the format. On `InputNumberField` it sends the
   * text of the field instead.
   */
  name?: string;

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
   * The number, for an app that keeps it itself, or `undefined` for an empty field. The field goes back to this number
   * when `onChange` does not take a new one.
   */
  value?: number | undefined;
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
    formatOptions = {},
    id: idProperty,
    incrementLabel,
    locale,
    max,
    min,
    name,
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
   * Id of the input element, which the step buttons and a label around the control need
   */
  const ownId = useId();
  const id = idProperty ?? ownId;

  /**
   * Whether an app holds the value. It does from its first number on, since `undefined` is then an empty field.
   */
  const [isControlled, setIsControlled] = useState(valueProperty !== undefined);

  if (valueProperty !== undefined && !isControlled) {
    setIsControlled(true);
  }

  /**
   * The last change, which is the value unless an app holds it. It is a new object each time, so that the field renders,
   * and shows the app's number again, also when the app refuses the change.
   */
  const [lastChange, setLastChange] = useState<NumberChange>({ value: defaultValue });
  const value = isControlled ? valueProperty : lastChange.value;

  /**
   * What was last written into the field, so that a number nobody typed is never read back from its rounded text
   */
  const writtenRef = useRef<WrittenNumber>({ hasTypedSeparator: true, text: undefined, value });

  /**
   * The change of someone that the app has not answered, so that the form hears of the answer and of nothing else
   */
  const openChangeRef = useRef<OpenChange>(undefined);

  // Stable reference so an inline `formatOptions` literal doesn't churn the format callbacks every render.
  const formatOptionsKey = JSON.stringify(formatOptions);
  const stableFormatOptions = useMemo<Intl.NumberFormatOptions>(
    () => JSON.parse(formatOptionsKey) as Intl.NumberFormatOptions,
    [formatOptionsKey],
  );

  /**
   * What writes the text in the field, and turns such a text into a number again
   */
  const numberText = useMemo(() => createNumberText(locale, stableFormatOptions), [locale, stableFormatOptions]);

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

      return numberText.write(inputValue);
    },
    [numberText],
  );

  /**
   * Reads what someone typed
   * @param text - The text in the field
   * @returns The number that the field shows for it, clamped between min and max, or `NaN` for none
   */
  const readTyped = useCallback(
    (text: string): number =>
      clamp(numberText.round(numberText.read(text, writtenRef.current.hasTypedSeparator)), min, max),
    [max, min, numberText],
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
      writtenRef.current = { hasTypedSeparator: false, text, value: nextValue };
    },
    [formatValue],
  );

  /**
   * Writes a new value into the field and asks the app to take it
   * @param nextValue - The value to change to
   */
  const changeValue = useCallback(
    (nextValue?: number): void => {
      // Not `value`: several steps can come before React renders the first.
      const isNew = nextValue !== writtenRef.current.value;

      writeValue(nextValue);
      setLastChange({ value: nextValue });

      if (isNew) {
        onChange?.(nextValue);
      }
    },
    [onChange, writeValue],
  );

  /**
   * Changes the value for someone, of which the form is to hear
   * @param nextValue - The value to change to
   */
  const changeForSomeone = useCallback(
    (nextValue?: number): void => {
      openChangeRef.current ??= { heardText: inputRef.current?.value ?? "", value };
      changeValue(nextValue);
    },
    [changeValue, value],
  );

  /**
   * Returns the number as a form gets it
   * @param text - The text in the field, which someone may still be typing
   */
  const getFormValue = useCallback(
    (text: string): string => {
      const { text: writtenText, value: writtenValue = Number.NaN } = writtenRef.current;
      const number = text === writtenText ? writtenValue : readTyped(text);

      return Number.isNaN(number) ? "" : String(number);
    },
    [readTyped],
  );

  /**
   * Takes what someone typed as the value, and does nothing if nobody typed
   */
  const handleCommit = useCallback(() => {
    const inputElement = inputRef.current;

    if (!inputElement || inputElement.value === writtenRef.current.text) {
      return;
    }

    const typedValue = readTyped(inputElement.value);

    changeForSomeone(Number.isNaN(typedValue) ? undefined : typedValue);
  }, [changeForSomeone, readTyped]);

  /**
   * Drops what was typed, and goes back to the default value unless an app holds the number, which is then its to reset
   */
  const handleReset = useCallback(() => {
    if (isControlled) {
      writeValue(valueProperty);
    } else {
      changeValue(defaultValue === undefined ? undefined : clamp(defaultValue, min, max));
    }
  }, [changeValue, defaultValue, isControlled, max, min, valueProperty, writeValue]);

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

      const { text, value: writtenValue = Number.NaN } = writtenRef.current;
      const currentValue = inputElement.value === text ? clamp(writtenValue, min, max) : readTyped(inputElement.value);

      changeForSomeone(clamp(operation(Number.isNaN(currentValue) ? 0 : currentValue), min, max));
    },
    [changeForSomeone, props.disabled, max, min, props.readOnly, readTyped],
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
      describedBy={describedBy}
      disabled={props.disabled}
      formatValue={formatValue}
      getFormValue={getFormValue}
      id={id}
      incrementLabel={incrementLabel}
      inputRef={inputRef}
      invalid={invalid}
      lastChange={lastChange}
      max={max}
      min={min}
      name={name}
      numberText={numberText}
      openChangeRef={openChangeRef}
      readOnly={props.readOnly}
      scope={__scopeInputNumber}
      value={value}
      writeValue={writeValue}
      writtenRef={writtenRef}
      onCommit={handleCommit}
      onDecrement={handleDecrement}
      onDecrementToMin={handleDecrementToMin}
      onIncrement={handleIncrement}
      onIncrementToMax={handleIncrementToMax}
      onReset={handleReset}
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
  ref,
  ...props
}: ScopedProps<InputNumberFieldProps>): JSX.Element {
  // Retrieve input number context and input scope
  const inputScope = useInputScope(__scopeInputNumber);
  const {
    describedBy,
    disabled,
    formatValue,
    getFormValue,
    id,
    inputRef,
    invalid,
    lastChange,
    max,
    min,
    name,
    numberText,
    onCommit,
    onDecrement,
    onDecrementToMin,
    onIncrement,
    onIncrementToMax,
    onReset,
    openChangeRef,
    readOnly,
    step,
    value,
    writeValue,
    writtenRef,
  } = useInputNumberContext(NUMBER_INPUT_FIELD_NAME, __scopeInputNumber);

  const composedRef = useComposedRefs(ref, inputRef);

  /**
   * Notes that someone typed, which the text alone does not show when they typed what was there.
   */
  const handleInput = useCallback<InputEventHandler<HTMLInputElement>>(
    (event) => {
      onInput?.(event);

      const { value: text } = event.currentTarget;
      const { data, inputType = "" } = event.nativeEvent as Partial<InputEvent>;
      // A deletion adds nothing, and a browser that fills the field in does not say what it adds.
      const added = data ?? (/^(?:delete|history)/.test(inputType) ? "" : text);
      const { hasTypedSeparator, value: writtenValue } = writtenRef.current;

      writtenRef.current = {
        // One before three digits is a group, also once someone deletes some of them.
        hasTypedSeparator: !numberText.isGrouped(text) && (hasTypedSeparator || /[.,]/.test(added)),
        text: undefined,
        value: writtenValue,
      };

      // Nobody leaves a field that a browser fills in, so its text counts at once.
      if (!isFocused(event.currentTarget)) {
        onCommit();
      }

      // The form hears of this text by the same event.
      openChangeRef.current = undefined;
    },
    [numberText, onCommit, onInput, openChangeRef, writtenRef],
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

          if (!numberText.canType(event.key, before, after)) {
            event.preventDefault();
          }
        }
      }
    },
    [numberText],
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
   * Steps by the turns of the wheel over the focused field.
   */
  const handleWheel = useEffectEvent((event: WheelEvent, readWheel: WheelReader): void => {
    // Firefox counts in lines only for a page that asks for the unit before the distance.
    const { deltaMode, deltaX, deltaY, timeStamp } = event;

    if (disabled || readOnly || !isFocused(inputRef.current)) {
      return;
    }

    // A sideways swipe scrolls, a pinch, which arrives as a wheel move with Control held, zooms, and a move that cannot
    // be canceled is part of a scroll that has begun.
    if (event.ctrlKey || !event.cancelable || Math.abs(deltaY) <= Math.abs(deltaX)) {
      return;
    }

    // Also while the moves add up to a step, or the page would scroll along.
    event.preventDefault();

    const step = readWheel({ deltaMode, deltaY, timeStamp });

    if (step > 0) {
      onIncrement();
    } else if (step < 0) {
      onDecrement();
    }
  });

  useEffect(() => {
    const inputElement = inputRef.current;
    const readWheel = createWheelReader();
    const listener = (event: WheelEvent): void => {
      handleWheel(event, readWheel);
    };

    inputElement?.addEventListener("wheel", listener);

    return (): void => {
      inputElement?.removeEventListener("wheel", listener);
    };
  }, [inputRef]);

  /**
   * Takes a text that came into the field before React did, unless someone is still typing it.
   */
  const takeEarlyText = useEffectEvent((): void => {
    const inputElement = inputRef.current;

    if (inputElement && inputElement.value !== inputElement.defaultValue && !isFocused(inputElement)) {
      onCommit();
      openChangeRef.current = undefined;
    }
  });

  useLayoutEffect(() => {
    takeEarlyText();
  }, []);

  /**
   * Shows the value when it changes, and after each change someone asked for, unless they are typing.
   */
  useLayoutEffect(() => {
    const inputElement = inputRef.current;

    if (!inputElement) {
      return;
    }

    // Until something is written, the text nobody typed is the one React rendered.
    const isUntouched = [writtenRef.current.text, inputElement.defaultValue].includes(inputElement.value);

    if (isUntouched || !isFocused(inputElement)) {
      writeValue(value);
    } else {
      writtenRef.current = { ...writtenRef.current, text: undefined, value };
    }
  }, [inputRef, lastChange, value, writeValue, writtenRef]);

  /**
   * Tells the form of a step, or of a typed number that is written another way, once the field shows what the app makes
   * of it.
   */
  useEffect(() => {
    const inputElement = inputRef.current;
    const openChange = openChangeRef.current;

    if (!inputElement || !openChange) {
      return;
    }

    const text = inputElement.value;
    // The app can answer later, or never: until then the field shows the number before.
    const isAnswered = value !== openChange.value || lastChange.value === openChange.value;

    openChangeRef.current = isAnswered ? undefined : { ...openChange, heardText: text };

    if (text !== openChange.heardText) {
      reportText(inputElement, openChange.heardText);
    }
  }, [inputRef, lastChange, openChangeRef, value]);

  useFormReset(inputRef, onReset);
  // With a name of its own, the field sends its text.
  useFormValue(inputRef, name === undefined || props.name !== undefined ? undefined : getFormValue);

  const hasValue = value !== undefined && !Number.isNaN(value);

  return (
    <InputPrimitive.Field
      ref={composedRef}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      aria-valuemax={max}
      aria-valuemin={min}
      aria-valuenow={hasValue ? value : undefined}
      aria-valuetext={hasValue ? formatValue(value) : undefined}
      defaultValue={formatValue(value)}
      disabled={disabled}
      id={id}
      // The number pad of an iPhone has no minus sign.
      inputMode={min !== undefined && min < 0 ? "text" : "decimal"}
      max={max}
      min={min}
      name={name}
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
 * How long after a press by a pointer its `click` can come, in milliseconds. A browser that waits for a second tap holds
 * it back.
 */
const CLICK_DELAY_MS = 500;

/**
 * How long a button is held before it goes on by itself, in milliseconds.
 */
const HOLD_DELAY_MS = 200;

/**
 * The same for a finger, which can rest on the button before it scrolls the page.
 */
const FINGER_HOLD_DELAY_MS = 500;

/**
 * The time between two steps of a button that is held, in milliseconds.
 */
const REPEAT_DELAY_MS = 100;

/**
 * The handlers of a step button.
 */
interface UseStepPressResult {
  /**
   * Stops a button that is held from going on
   */
  endPress: () => void;

  /**
   * Steps on a tap, and on a `click` that no pointer made
   */
  handleClick: MouseEventHandler<HTMLButtonElement>;

  /**
   * Steps on Enter and Space
   */
  handleKeyDown: KeyboardEventHandler<HTMLButtonElement>;

  /**
   * Leaves the focus in the field that has it, or a tap would close the on-screen keyboard
   */
  handleMouseDown: MouseEventHandler<HTMLButtonElement>;

  /**
   * Gives the field the focus from a mouse, steps unless the press may be the start of a scroll, and goes on while the
   * pointer is down
   */
  handlePointerDown: PointerEventHandler<HTMLButtonElement>;

  /**
   * Ends the press, for the `click` that follows
   */
  handlePointerUp: PointerEventHandler<HTMLButtonElement>;
}

/**
 * Turns what someone does to a step button into steps.
 *
 * @param step - Makes a step, and tells whether there was one to make
 * @param inputRef - The field, which takes the keys after a press by mouse
 * @returns The handlers for the button
 */
function useStepPress(step: () => boolean, inputRef: RefObject<HTMLInputElement | null>): UseStepPressResult {
  /**
   * The latest step, since a button that is held makes one after the other.
   */
  const stepRef = useLatest(step);

  /**
   * Whether the press that is going on still has its step to make, when it ends in a `click`.
   */
  const isTapRef = useRef(false);

  /**
   * When a press that has nothing left to do was last released on the button.
   */
  const releaseTimeRef = useRef(Number.NEGATIVE_INFINITY);

  /**
   * Ref to store a timeout ID for managing repeated button actions.
   */
  const timeoutIdRef = useRef<ReturnType<typeof setTimeout>>(null);

  /**
   * Clears the next step of a button that is held.
   */
  const endPress = useCallback(() => {
    isTapRef.current = false;

    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
  }, []);

  useEffect(() => endPress, [endPress]);

  const handlePointerDown = useCallback<PointerEventHandler<HTMLButtonElement>>(
    (event) => {
      // On macOS a click with Control held asks for the context menu, as the secondary button does.
      if (event.button !== 0 || event.ctrlKey) {
        return;
      }

      // Goes on until there is no step left to make, as at the bound or once the app turns the control off.
      const goOn = (): void => {
        isTapRef.current = false;

        if (stepRef.current()) {
          timeoutIdRef.current = setTimeout(goOn, REPEAT_DELAY_MS);
        }
      };

      // A second finger on the button would leave the timeout of the first one without an end.
      endPress();

      if (event.pointerType === "touch" || event.pointerType === "pen") {
        isTapRef.current = true;
        timeoutIdRef.current = setTimeout(goOn, FINGER_HOLD_DELAY_MS);

        return;
      }

      // Another field can lose the focus by this and tell its app what was typed, which the step has to know.
      flushSync(() => {
        inputRef.current?.focus({ preventScroll: true });
      });

      if (stepRef.current()) {
        timeoutIdRef.current = setTimeout(goOn, HOLD_DELAY_MS);
      }
    },
    [endPress, inputRef, stepRef],
  );

  const handleMouseDown = useCallback<MouseEventHandler<HTMLButtonElement>>(
    (event) => {
      if (isFocused(inputRef.current)) {
        event.preventDefault();
      }
    },
    [inputRef],
  );

  const handlePointerUp = useCallback<PointerEventHandler<HTMLButtonElement>>(
    (event) => {
      releaseTimeRef.current = isTapRef.current ? Number.NEGATIVE_INFINITY : event.timeStamp;
      endPress();
    },
    [endPress],
  );

  const handleClick = useCallback<MouseEventHandler<HTMLButtonElement>>(
    (event) => {
      // A press has made its step already, but for a tap. A screen reader and voice control send the `click` alone.
      const isEndOfPress = event.timeStamp - releaseTimeRef.current < CLICK_DELAY_MS;

      releaseTimeRef.current = Number.NEGATIVE_INFINITY;

      if (!isEndOfPress) {
        stepRef.current();
      }
    },
    [stepRef],
  );

  const handleKeyDown = useCallback<KeyboardEventHandler<HTMLButtonElement>>(
    (event) => {
      if (event.key === "Enter" || event.key === " ") {
        // The key would send a `click` too.
        event.preventDefault();
        stepRef.current();
      }
    },
    [stepRef],
  );

  return { endPress, handleClick, handleKeyDown, handleMouseDown, handlePointerDown, handlePointerUp };
}

/**
 * Props for the NumberStepperButton component.
 */
interface NumberStepperButtonProps extends ComponentProps<"button"> {
  /**
   * Gives the behavior to the one child, such as a styled button, instead of rendering a `button`.
   *
   * @defaultValue false
   */
  asChild?: boolean;

  /**
   * The operation to perform when the button is pressed.
   * - `'increment'`: Increases the value.
   * - `'decrement'`: Decreases the value.
   */
  operation: "decrement" | "increment";
}

function NumberStepperButton({
  __scopeInputNumber,
  onClick,
  onContextMenu,
  onKeyDown,
  onMouseDown,
  onPointerCancel,
  onPointerDown,
  onPointerLeave,
  onPointerUp,
  operation,
  ref,
  ...props
}: ScopedProps<NumberStepperButtonProps>): JSX.Element {
  // Destructures relevant context values for the button functionality.
  const {
    decrementLabel,
    disabled,
    id,
    incrementLabel,
    inputRef,
    max,
    min,
    onDecrement,
    onIncrement,
    readOnly,
    value,
    writtenRef,
  } = useInputNumberContext(NUMBER_STEPPER_BUTTON_NAME, __scopeInputNumber);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const composedRef = useComposedRefs(ref, buttonRef);

  // Only the button that would push past a bound is off — the opposite one must stay usable.
  const isAtBound =
    value !== undefined &&
    (operation === "increment" ? max !== undefined && value >= max : min !== undefined && value <= min);

  /**
   * Makes a step, and tells whether there was one to make
   */
  const step = (): boolean => {
    // A number that someone has just typed is not the value yet: the field still has the focus as a pointer comes down.
    const isTyped = inputRef.current?.value !== writtenRef.current.text;
    // A disabled `fieldset` turns the button off, and a browser sends it the press of a pointer all the same.
    const isOff = disabled || buttonRef.current?.matches(":disabled");

    if (isOff || readOnly || (isAtBound && !isTyped)) {
      return false;
    }

    if (operation === "increment") {
      onIncrement();
    } else {
      onDecrement();
    }

    return true;
  };

  const { endPress, handleClick, handleKeyDown, handleMouseDown, handlePointerDown, handlePointerUp } = useStepPress(
    step,
    inputRef,
  );

  // A label belongs to the first button or field in it. Around the whole control that can be this button: a press on the
  // text of the label would step, and the field would have no name.
  useEffect(() => {
    const label = inputRef.current?.closest("label");

    if (!label || label.control !== buttonRef.current || label.hasAttribute("for")) {
      return;
    }

    label.htmlFor = id;

    return (): void => {
      if (label.htmlFor === id) {
        label.removeAttribute("for");
      }
    };
  }, [id, inputRef]);

  /**
   * Prevents the context menu from displaying when the button is right-clicked.
   *
   * @param event - The mouse event triggered by the right-click.
   */
  const handleContextMenu = useCallback<MouseEventHandler<HTMLButtonElement>>((event) => {
    event.preventDefault();
  }, []);

  return (
    <Primitive.button
      ref={composedRef}
      aria-controls={id}
      // The browser takes the focus off a button that turns `disabled`, as a step to the bound would do.
      aria-disabled={disabled ? undefined : isAtBound || (readOnly ?? false)}
      aria-label={operation === "increment" ? incrementLabel : decrementLabel}
      disabled={disabled}
      // The arrow keys do the same in the field.
      tabIndex={-1}
      type="button"
      onClick={composeEventHandlers(onClick, handleClick)}
      onContextMenu={composeEventHandlers(onContextMenu, handleContextMenu)}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
      onMouseDown={composeEventHandlers(onMouseDown, handleMouseDown)}
      onPointerDown={composeEventHandlers(onPointerDown, handlePointerDown)}
      // A caller cannot prevent these three, or a number would go on counting by itself.
      onPointerCancel={composeEventHandlers(onPointerCancel, endPress, { checkForDefaultPrevented: false })}
      onPointerLeave={composeEventHandlers(onPointerLeave, endPress, { checkForDefaultPrevented: false })}
      onPointerUp={composeEventHandlers(onPointerUp, handlePointerUp, { checkForDefaultPrevented: false })}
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
 * Checks if an element has the focus
 *
 * @remarks Asks the shadow root it may be in, since the document only names the host. `:focus` does not match while the
 * window is in the background.
 *
 * @param element - The element to check
 * @returns True if the element has the focus
 */
function isFocused(element: Element | null): boolean {
  const root = element?.getRootNode() as Document | ShadowRoot | undefined;

  return root !== undefined && root.activeElement === element;
}

/**
 * Tells the form of a field that it has another text, which nobody typed
 *
 * @param inputElement - The field, which has the new text already
 * @param heardText - The text that the form has heard of
 */
function reportText(inputElement: HTMLInputElement, heardText: string): void {
  const { value: text } = inputElement;

  // React takes an event for a change when the text is not the one it has seen last, and this way it does not see it.
  inputElement.value = heardText;
  Reflect.set(Object.getPrototypeOf(inputElement) as object, "value", text, inputElement);
  inputElement.dispatchEvent(new Event("change", { bubbles: true }));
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
