import { composeEventHandlers, Context, useComposedRefs } from "radix-ui/internal";
import type { ComponentProps, JSX, ReactNode, RefObject } from "react";
import { useRef } from "react";

import { usePressBeside } from "#hooks/use-press-beside";

// ── Component: Input ─────────────────────────────────────────────────────────────────────────────────────────────────

const INPUT_NAME = "Input";

/**
 * Type for adding scope to component props
 *
 * @remarks A type alias, since an interface cannot extend the type parameter `P` it scopes.
 */
type ScopedProps<P> = P & {
  /**
   * Context.Scope for the Input component context
   */
  __scopeInput?: Context.Scope;
};

const [createInputContext, createScope] = Context.createContextScope(INPUT_NAME);
/**
 * @since 0.18.0
 */
const createInputScope: Context.CreateScope = createScope;

/**
 * Context value for the Input component
 */
interface InputContextValue {
  /**
   * Reference to the input element
   */
  inputRef: RefObject<HTMLInputElement | null>;

  /**
   * Whether the input is disabled
   */
  disabled?: boolean | undefined;

  /**
   * Whether the input is in read-only mode
   */
  readOnly?: boolean | undefined;
}

const [InputContextProvider, useInputContext] = createInputContext<InputContextValue>(INPUT_NAME);

/**
 * Props for the Input component, whose other props go to the container
 *
 * @since 0.3.16-canary.0
 */
interface InputProps extends Omit<ComponentProps<"div">, "prefix"> {
  /**
   * Whether the input is disabled
   */
  disabled?: boolean;

  /**
   * Position of the loading spinner - either before or after the input
   */
  loaderPosition?: "prefix" | "suffix";

  /**
   * Whether the input is in the loading state
   */
  loading?: boolean;

  /**
   * Element to display before the input
   */
  prefix?: ReactNode;

  /**
   * Whether the input is in read-only mode
   */
  readOnly?: boolean;

  /**
   * Custom spinner element for loading state
   */
  spinner?: ReactNode;

  /**
   * Element to display after the input
   */
  suffix?: ReactNode;
}

/**
 * Opens the picker of a file input, as a press on its label does, and gives any other input the focus.
 */
function activateInput(input: HTMLInputElement): void {
  if (input.type === "file") {
    input.click();
  } else {
    input.focus();
  }
}

/**
 * @since 0.3.16-canary.0
 */
function Input(inputProps: ScopedProps<InputProps>): JSX.Element {
  const {
    __scopeInput,
    children,
    disabled,
    loaderPosition = "prefix",
    loading,
    onMouseDown,
    onPointerDown,
    prefix,
    readOnly,
    spinner,
    suffix,
    ...props
  } = inputProps;

  /**
   * Reference to the input element
   */
  const inputRef = useRef<HTMLInputElement>(null);

  const { handleMouseDown, handlePointerDown } = usePressBeside(() => inputRef.current, activateInput);

  return (
    <InputContextProvider disabled={disabled} inputRef={inputRef} readOnly={readOnly} scope={__scopeInput}>
      <div
        data-disabled={disabled}
        data-readonly={readOnly}
        role="presentation"
        onMouseDown={composeEventHandlers(onMouseDown, handleMouseDown)}
        onPointerDown={composeEventHandlers(onPointerDown, handlePointerDown, { checkForDefaultPrevented: false })}
        {...props}
      >
        {loading && loaderPosition === "prefix" ? spinner : prefix}
        {children}
        {loading && loaderPosition === "suffix" ? spinner : suffix}
      </div>
    </InputContextProvider>
  );
}

// ── Component: InputField ────────────────────────────────────────────────────────────────────────────────────────────

const INPUT_FIELD_NAME = "InputField";

/**
 * Props for the InputField component
 *
 * @since 0.3.16-canary.0
 */
type InputFieldProps = ComponentProps<"input">;

/**
 * @since 0.3.16-canary.0
 */
function InputField({ __scopeInput, ref, ...props }: ScopedProps<InputFieldProps>): JSX.Element {
  /**
   * Context values from parent Input component
   */
  const { disabled, inputRef, readOnly } = useInputContext(INPUT_FIELD_NAME, __scopeInput);

  const composedRef = useComposedRefs(ref, inputRef);

  return <input ref={composedRef} disabled={disabled} readOnly={readOnly} type="text" {...props} />;
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { createInputScope, InputField as Field, Input, InputField, Input as Root };

export type { InputFieldProps, InputProps };
