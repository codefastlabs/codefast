import * as CheckboxPrimitive from "radix-ui/checkbox";
import * as Direction from "radix-ui/direction";
import { Context } from "radix-ui/internal";
import { RovingFocus } from "radix-ui/internal";
import { composeEventHandlers, useComposedRefs, useControllableState } from "radix-ui/internal";
import type { ComponentProps, JSX } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

// ── Context: CheckboxGroup ───────────────────────────────────────────────────────────────────────────────────────────

const CHECKBOX_GROUP_NAME = "CheckboxGroup";

/**
 * Type for components that can be scoped within the CheckboxGroup context
 *
 * @remarks A type alias, since an interface cannot extend the type parameter `P` it scopes.
 */
type ScopedProps<P> = P & {
  /**
   * Optional scope for the CheckboxGroup component
   */
  __scopeCheckboxGroup?: Context.Scope;
};

const [createCheckboxGroupContext, createScope] = Context.createContextScope(CHECKBOX_GROUP_NAME, [
  RovingFocus.createRovingFocusGroupScope,
  CheckboxPrimitive.createCheckboxScope,
]);
/**
 * @since 0.18.0
 */
const createCheckboxGroupScope: Context.CreateScope = createScope;

const useRovingFocusGroupScope = RovingFocus.createRovingFocusGroupScope();
const useCheckboxScope = CheckboxPrimitive.createCheckboxScope();

/**
 * Context values shared between CheckboxGroup components
 */
interface CheckboxGroupContextValue {
  /**
   * Whether all checkbox items are disabled
   */
  disabled: boolean;

  /**
   * Function called when a checkbox item is checked
   * @param value - The value of the checked item
   */
  onItemCheck: (value: string) => void;

  /**
   * Function called when a checkbox item is unchecked
   * @param value - The value of the unchecked item
   */
  onItemUncheck: (value: string) => void;

  /**
   * Whether checkbox selection is required
   */
  required: boolean;

  /**
   * Array of the values the group started with, which a form reset goes back to
   */
  initialValue?: Array<string> | undefined;

  /**
   * Optional name attribute for the checkbox group form field
   */
  name?: string | undefined;

  /**
   * Array of currently selected checkbox values
   */
  value?: Array<string> | undefined;
}

const [CheckboxGroupContextProvider, useCheckboxGroupContext] =
  createCheckboxGroupContext<CheckboxGroupContextValue>(CHECKBOX_GROUP_NAME);

// ── Component: CheckboxGroup ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * Base props for the CheckboxGroup component
 */
interface CheckboxGroupBaseProps {
  /**
   * Default values for the checkbox group when uncontrolled
   */
  defaultValue?: Array<string>;

  /**
   * Direction for roving focus navigation
   */
  dir?: RovingFocus.RovingFocusGroupProps["dir"];

  /**
   * Whether the entire checkbox group is disabled
   *
   * @defaultValue false
   */
  disabled?: boolean;

  /**
   * Whether focus should loop to the start/end when reaching the boundaries
   *
   * @defaultValue true
   */
  loop?: RovingFocus.RovingFocusGroupProps["loop"];

  /**
   * Name attribute for the checkbox group form field
   */
  name?: CheckboxGroupContextValue["name"];

  /**
   * Callback fired when the selected values change
   * @param value - The new array of selected values
   */
  onValueChange?: (value: Array<string>) => void;

  /**
   * Which arrow keys move between the items: Left and Right, or Up and Down. Without it all four do; it does not lay
   * the items out.
   */
  orientation?: RovingFocus.RovingFocusGroupProps["orientation"];

  /**
   * Whether at least one item must be checked: a form is not sent without one, and the last checked item stays checked
   *
   * @defaultValue false
   */
  required?: boolean;

  /**
   * Controlled values for the checkbox group
   */
  value?: CheckboxGroupContextValue["value"];
}

/**
 * Props for the CheckboxGroup component
 *
 * @since 0.3.16-canary.0
 */
interface CheckboxGroupProps
  extends CheckboxGroupBaseProps, Omit<ComponentProps<"div">, keyof CheckboxGroupBaseProps> {}

/**
 * CheckboxGroup component that manages a group of checkboxes with roving focus
 *
 * @since 0.3.16-canary.0
 */
function CheckboxGroup({
  __scopeCheckboxGroup,
  defaultValue,
  dir,
  disabled = false,
  loop = true,
  name,
  onValueChange,
  orientation,
  ref,
  required = false,
  value: valueProperty,
  ...props
}: ScopedProps<CheckboxGroupProps>): JSX.Element {
  /**
   * Context.Scope for the RovingFocusGroup component
   */
  const rovingFocusGroupScope = useRovingFocusGroupScope(__scopeCheckboxGroup);

  /**
   * Direction for layout and navigation
   */
  const direction = Direction.useDirection(dir);

  /**
   * State for managing selected checkbox values
   */
  const [value, setValue] = useControllableState<Array<string> | undefined>({
    defaultProp: defaultValue,
    onChange: (nextValue = []) => onValueChange?.(nextValue),
    prop: valueProperty,
  });

  /**
   * Values the group started with
   */
  const [initialValue] = useState(value);

  const rootRef = useRef<HTMLDivElement>(null);
  const composedRef = useComposedRefs(ref, rootRef);

  /**
   * Puts the group back to its first values when its form is reset
   */
  useEffect(() => {
    const form = rootRef.current?.closest("form");

    const handleReset = (): void => {
      setValue(initialValue);
    };

    form?.addEventListener("reset", handleReset);

    return (): void => {
      form?.removeEventListener("reset", handleReset);
    };
  }, [initialValue, setValue]);

  /**
   * Handles checking a checkbox item
   * @param itemValue - Value of the checkbox being checked
   */
  const handleItemCheck = useCallback(
    (itemValue: string) => {
      setValue((previousValue) => [...(previousValue ?? []), itemValue]);
    },
    [setValue],
  );

  /**
   * Handles unchecking a checkbox item
   * @param itemValue - Value of the checkbox being unchecked
   */
  const handleItemUncheck = useCallback(
    (itemValue: string) => {
      setValue((previousValue) => {
        const currentValue = previousValue ?? [];

        // If this is the last selected item and required=true, prevent unchecking
        if (required && currentValue.length === 1 && currentValue[0] === itemValue) {
          return currentValue; // Keep the current state
        }

        // Otherwise, proceed with unchecking
        return currentValue.filter((inputValue) => inputValue !== itemValue);
      });
    },
    [setValue, required],
  );

  return (
    <CheckboxGroupContextProvider
      disabled={disabled}
      initialValue={initialValue}
      name={name}
      required={required}
      scope={__scopeCheckboxGroup}
      value={value}
      onItemCheck={handleItemCheck}
      onItemUncheck={handleItemUncheck}
    >
      <RovingFocus.Root
        asChild
        {...rovingFocusGroupScope}
        dir={direction}
        loop={loop}
        {...(orientation === undefined ? {} : { orientation })}
      >
        <div ref={composedRef} data-disabled={disabled ? "" : undefined} dir={direction} role="group" {...props} />
      </RovingFocus.Root>
    </CheckboxGroupContextProvider>
  );
}

// ── Component: CheckboxGroupItem ─────────────────────────────────────────────────────────────────────────────────────
const ITEM_NAME = "CheckboxGroupItem";

/**
 * Props for the CheckboxGroupItem component
 *
 * @since 0.3.16-canary.0
 */
interface CheckboxGroupItemProps extends Omit<
  ComponentProps<typeof CheckboxPrimitive.Root>,
  "checked" | "defaultChecked" | "name" | "onCheckedChange"
> {
  /**
   * Value of the checkbox item, used to identify the item within the group
   */
  value: string;

  /**
   * Whether this specific checkbox item is disabled
   */
  disabled?: boolean;
}

/**
 * Individual checkbox item within a CheckboxGroup
 *
 * @since 0.3.16-canary.0
 */
function CheckboxGroupItem({
  __scopeCheckboxGroup,
  disabled,
  onClick,
  ...props
}: ScopedProps<CheckboxGroupItemProps>): JSX.Element {
  /**
   * Context values from the parent CheckboxGroup
   */
  const context = useCheckboxGroupContext(ITEM_NAME, __scopeCheckboxGroup);

  /**
   * Combined disabled state from both context and props
   */
  const isDisabled = context.disabled || disabled;

  /**
   * Context.Scope for the RovingFocusGroup component
   */
  const rovingFocusGroupScope = useRovingFocusGroupScope(__scopeCheckboxGroup);

  /**
   * Context.Scope for the Checkbox component
   */
  const checkboxScope = useCheckboxScope(__scopeCheckboxGroup);

  /**
   * Whether this checkbox is currently checked
   */
  const checked = context.value?.includes(props.value) ?? false;

  return (
    <RovingFocus.Item asChild {...rovingFocusGroupScope} active={checked} focusable={!isDisabled}>
      <CheckboxPrimitive.Root
        checked={checked}
        // What a form reset puts the hidden input back to, also in an item that joins the group later.
        defaultChecked={context.initialValue?.includes(props.value) ?? false}
        disabled={isDisabled}
        name={context.name}
        // One checked item is enough: from then on the form asks for no other.
        required={context.required && !context.value?.length}
        {...checkboxScope}
        {...props}
        // A form reset calls `onCheckedChange` too, item by item, and the group takes a reset as a whole.
        onClick={composeEventHandlers(onClick, () => {
          if (checked) {
            context.onItemUncheck(props.value);
          } else {
            context.onItemCheck(props.value);
          }
        })}
      />
    </RovingFocus.Item>
  );
}

// ── Component: CheckboxGroupIndicator ────────────────────────────────────────────────────────────────────────────────

/**
 * Props for the CheckboxGroupIndicator component
 *
 * @since 0.3.16-canary.0
 */
type CheckboxGroupIndicatorProps = ComponentProps<typeof CheckboxPrimitive.Indicator>;

/**
 * Visual indicator component for a CheckboxGroupItem
 *
 * @since 0.3.16-canary.0
 */
function CheckboxGroupIndicator({
  __scopeCheckboxGroup,
  ...props
}: ScopedProps<CheckboxGroupIndicatorProps>): JSX.Element {
  /**
   * Context.Scope for the Checkbox component
   */
  const checkboxScope = useCheckboxScope(__scopeCheckboxGroup);

  return <CheckboxPrimitive.Indicator {...checkboxScope} {...props} />;
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  CheckboxGroup,
  CheckboxGroupIndicator,
  CheckboxGroupItem,
  createCheckboxGroupScope,
  CheckboxGroupIndicator as Indicator,
  CheckboxGroupItem as Item,
  CheckboxGroup as Root,
};

export type { CheckboxGroupIndicatorProps, CheckboxGroupItemProps, CheckboxGroupProps };
