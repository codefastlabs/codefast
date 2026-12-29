import * as CheckboxPrimitive from "radix-ui/checkbox";
import * as Direction from "radix-ui/direction";
import { Context } from "radix-ui/internal";
import { RovingFocus } from "radix-ui/internal";
import { composeEventHandlers, useComposedRefs, useControllableState } from "radix-ui/internal";
import type { ComponentProps, JSX } from "react";
import { useCallback, useRef, useState } from "react";

import { useFieldsetDisabled } from "#hooks/use-fieldset-disabled";
import { useFormReset } from "#hooks/use-form-reset";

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
   * The values of the items checked at first, when `value` does not decide them.
   */
  defaultValue?: Array<string>;

  /**
   * The reading direction; without it, the `DirectionProvider` above decides.
   */
  dir?: RovingFocus.RovingFocusGroupProps["dir"];

  /**
   * Whether every item is out of use: grayed, and passed over by clicks and by the keyboard.
   *
   * @defaultValue false
   */
  disabled?: boolean;

  /**
   * Whether the arrow keys go on from the last item to the first, and back.
   *
   * @defaultValue true
   */
  loop?: RovingFocus.RovingFocusGroupProps["loop"];

  /**
   * The name each checked item sends its `value` under when its form is submitted.
   */
  name?: CheckboxGroupContextValue["name"];

  /**
   * Called with the values of all the checked items when one is checked or unchecked.
   */
  onValueChange?: (value: Array<string>) => void;

  /**
   * Which arrow keys move between the items: Left and Right, or Up and Down. Without it all four do; it does not lay
   * the items out.
   */
  orientation?: RovingFocus.RovingFocusGroupProps["orientation"];

  /**
   * Whether at least one item must be checked: a form is not sent without one, and the last checked item stays checked.
   *
   * @defaultValue false
   */
  required?: boolean;

  /**
   * The values of the checked items, for an app that keeps them itself.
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
  disabled: disabledProperty = false,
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

  const rootRef = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, rootRef, setRoot);

  /**
   * A browser takes the items in a disabled fieldset out of use, and the group would stay a Tab stop with none in it
   */
  const isFieldsetDisabled = useFieldsetDisabled(root);
  const disabled = disabledProperty || isFieldsetDisabled;

  /**
   * Puts the group back to its default when its form is reset, unless the app holds the values: it resets those itself
   */
  useFormReset(rootRef, () => {
    if (valueProperty === undefined) {
      // Compared by content, since an app may write `defaultValue` anew in each render.
      setValue((previousValue) =>
        JSON.stringify(previousValue ?? []) === JSON.stringify(defaultValue ?? []) ? previousValue : defaultValue,
      );
    }
  });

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
   * What the group's array holds while this item is checked.
   */
  value: string;

  /**
   * Whether this item alone is out of use: grayed, and passed over by clicks and by the keyboard.
   *
   * @defaultValue false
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
