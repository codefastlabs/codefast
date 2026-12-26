import { Context, useComposedRefs } from "radix-ui/internal";
import type * as LabelPrimitive from "radix-ui/label";
import * as Slot from "radix-ui/slot";
import type { ComponentProps, HTMLAttributes, JSX, ReactNode, RefObject } from "react";
import { cloneElement, isValidElement, useCallback, useEffect, useId, useRef, useState } from "react";
import type { Control, ControllerProps, FieldError, FieldPath, FieldValues, RegisterOptions } from "react-hook-form";
import { Controller, FormProvider, useFormContext, useFormState } from "react-hook-form";

import { Label } from "#components/label";
import { cn } from "#lib/utils";

// ── Component: Form ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FormProps = ComponentProps<typeof FormProvider>;

/**
 * @since 0.3.16-canary.0
 */
const Form: typeof FormProvider = FormProvider;

// ── Context: FormField ───────────────────────────────────────────────────────────────────────────────────────────────

const FORM_FIELD_NAME = "FormField";

// A type alias, since an interface cannot extend the type parameter `P` it scopes.
type ScopedProps<P> = P & { __scopeFormField?: Context.Scope };

const [createFormFieldContext, createScope] = Context.createContextScope(FORM_FIELD_NAME);
/**
 * @since 0.18.0
 */
const createFormFieldScope: Context.CreateScope = createScope;

interface FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  name: TName;
}

const [FormFieldContextProvider, useFormFieldContext] = createFormFieldContext<FormFieldContextValue>(FORM_FIELD_NAME);

function useFormItem(
  consumerName: string,
  scope: Context.Scope,
): {
  formDescribedBy: string | undefined;
  formDescriptionId: string;
  formItemId: string;
  formLabelId: string;
  formLabelledBy: string | undefined;
  formMessageId: string;
  id: string;
  invalid: boolean;
  isDirty: boolean;
  isTouched: boolean;
  isValidating: boolean;
  name: string;
  error?: FieldError;
} {
  const { descriptionId, id, labelId, messageId } = useFormItemContext(consumerName, scope);
  const { name } = useFormFieldContext(consumerName, scope);
  const { getFieldState } = useFormContext();
  const formState = useFormState({ name });
  const fieldState = getFieldState(name, formState);

  const describedByIds = [descriptionId, messageId].filter((partId) => partId !== undefined);

  return {
    formDescribedBy: describedByIds.length > 0 ? describedByIds.join(" ") : undefined,
    formDescriptionId: `form-item-description-${id}`,
    formItemId: `form-item-${id}`,
    formLabelId: `form-item-label-${id}`,
    formLabelledBy: labelId,
    formMessageId: `form-item-message-${id}`,
    id,
    name,
    ...fieldState,
  };
}

// ── Component: FormField ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface FormFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends ControllerProps<TFieldValues, TName> {
  /**
   * The `control` that `useForm` returned; it types `name`. Inside `Form` it may be left out.
   */
  control?: Control<TFieldValues>;
  /**
   * Whether the field is out of use: `field.disabled` is set for its control, no rule runs, and the submitted values
   * leave it out.
   */
  disabled?: boolean;
  /**
   * The field, as a path into the form's values, such as `address.city`.
   */
  name: TName;
  /**
   * Returns the `FormItem`; spread `field` on the control to bind it.
   */
  render: ControllerProps<TFieldValues, TName>["render"];
  /**
   * What makes the value wrong, such as `required` or `minLength`, each with its message. A `resolver` on `useForm`
   * replaces them.
   */
  rules?: Omit<RegisterOptions<TFieldValues, TName>, "disabled" | "setValueAs" | "valueAsDate" | "valueAsNumber">;
}

/**
 * @since 0.3.16-canary.0
 */
function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(formFieldProps: ScopedProps<FormFieldProps<TFieldValues, TName>>): JSX.Element {
  const { __scopeFormField, ...props } = formFieldProps;

  return (
    <FormFieldContextProvider name={props.name} scope={__scopeFormField}>
      <Controller {...props} />
    </FormFieldContextProvider>
  );
}

// ── Context: FormItem ────────────────────────────────────────────────────────────────────────────────────────────────

const FORM_ITEM_NAME = "FormItem";

/** Takes the id of a part that is there, or `undefined` once it is gone. */
type SetPartId = (partId: string | undefined) => void;

// The ids are strings, not one object. React can apply an update again, which would make that object anew each time, so
// every part that reads it would render and report again, without end.
interface FormItemContextValue {
  /** The id the control brings, `undefined` while it has the one the item gives it. */
  controlId: string | undefined;
  descriptionId: string | undefined;
  id: string;
  /** The id a group points at for its name, `undefined` where the label's `htmlFor` reaches a native control. */
  labelId: string | undefined;
  labelRef: RefObject<HTMLLabelElement | null>;
  messageId: string | undefined;
  readLabelId: () => void;
  setControlId: SetPartId;
  setDescriptionId: SetPartId;
  setMessageId: SetPartId;
}

const [FormItemContextProvider, useFormItemContext] = createFormFieldContext<FormItemContextValue>(FORM_ITEM_NAME);

/** Reports a part to its item while it is rendered, so no other part points at an id that is not there. */
function useMountedFormPart(setPartId: SetPartId, partId: string | undefined): void {
  useEffect(() => {
    if (partId === undefined) {
      return;
    }

    setPartId(partId);

    return (): void => {
      setPartId(undefined);
    };
  }, [partId, setPartId]);
}

// ── Component: FormItem ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FormItemProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function FormItem({ __scopeFormField, className, ...props }: ScopedProps<FormItemProps>): JSX.Element {
  const id = useId();
  const labelRef = useRef<HTMLLabelElement>(null);
  const [controlId, setControlId] = useState<string>();
  const [descriptionId, setDescriptionId] = useState<string>();
  const [labelId, setLabelId] = useState<string>();
  const [messageId, setMessageId] = useState<string>();
  const readLabelId = useCallback(() => {
    const label = labelRef.current;

    setLabelId(label === null || label.control ? undefined : label.id);
  }, []);

  return (
    <FormItemContextProvider
      controlId={controlId}
      descriptionId={descriptionId}
      id={id}
      labelId={labelId}
      labelRef={labelRef}
      messageId={messageId}
      readLabelId={readLabelId}
      scope={__scopeFormField}
      setControlId={setControlId}
      setDescriptionId={setDescriptionId}
      setMessageId={setMessageId}
    >
      <div className={cn("grid gap-2", className)} data-slot="form-item" {...props} />
    </FormItemContextProvider>
  );
}

// ── Component: FormLabel ─────────────────────────────────────────────────────────────────────────────────────────────

const FORM_LABEL_NAME = "FormLabel";

/**
 * @since 0.3.16-canary.0
 */
type FormLabelProps = ComponentProps<typeof LabelPrimitive.Root>;

/**
 * @since 0.3.16-canary.0
 */
function FormLabel({ __scopeFormField, htmlFor, id, ref, ...props }: ScopedProps<FormLabelProps>): JSX.Element {
  const { error, formItemId, formLabelId } = useFormItem(FORM_LABEL_NAME, __scopeFormField);
  const { controlId, labelRef, readLabelId } = useFormItemContext(FORM_LABEL_NAME, __scopeFormField);
  const composedRef = useComposedRefs(ref, labelRef);

  // Runs after each render, since a new `id` or `htmlFor` changes what a group points at, and when the label goes.
  useEffect(() => {
    readLabelId();

    return readLabelId;
  });

  return (
    <Label
      ref={composedRef}
      data-invalid={error ? true : undefined}
      data-slot="form-label"
      htmlFor={htmlFor ?? controlId ?? formItemId}
      id={id ?? formLabelId}
      {...props}
    />
  );
}

// ── Component: FormControl ───────────────────────────────────────────────────────────────────────────────────────────

const FORM_CONTROL_NAME = "FormControl";

/**
 * @since 0.3.16-canary.0
 */
type FormControlProps = ComponentProps<typeof Slot.Root>;

/**
 * @since 0.3.16-canary.0
 */
function FormControl({ __scopeFormField, children, id, ref, ...props }: ScopedProps<FormControlProps>): JSX.Element {
  const { error, formDescribedBy, formItemId, formLabelledBy } = useFormItem(FORM_CONTROL_NAME, __scopeFormField);
  const { readLabelId, setControlId } = useFormItemContext(FORM_CONTROL_NAME, __scopeFormField);
  // A group can take the place of a native control, or give way to one, without the label rendering again.
  const composedRef = useComposedRefs(ref, readLabelId);
  const control = isValidElement<HTMLAttributes<HTMLElement>>(children) ? children : undefined;
  const controlProps = { ...props, ...control?.props };
  const controlId = control?.props.id ?? id;
  // Without this, `aria-labelledby` would win over an `aria-label` the control brings.
  const labelledBy = controlProps["aria-label"] === undefined ? formLabelledBy : undefined;

  useMountedFormPart(setControlId, controlId);

  return (
    <Slot.Root
      ref={composedRef}
      aria-describedby={formDescribedBy}
      aria-invalid={Boolean(error)}
      {...(labelledBy === undefined ? {} : { "aria-labelledby": labelledBy })}
      {...props}
    >
      {control ? cloneElement(control, { id: controlId ?? formItemId }) : children}
    </Slot.Root>
  );
}

// ── Component: FormDescription ───────────────────────────────────────────────────────────────────────────────────────

const FORM_DESCRIPTION_NAME = "FormDescription";

/**
 * @since 0.3.16-canary.0
 */
type FormDescriptionProps = ComponentProps<"p">;

/**
 * @since 0.3.16-canary.0
 */
function FormDescription({
  __scopeFormField,
  className,
  id,
  ...props
}: ScopedProps<FormDescriptionProps>): JSX.Element {
  const { formDescriptionId } = useFormItem(FORM_DESCRIPTION_NAME, __scopeFormField);
  const { setDescriptionId } = useFormItemContext(FORM_DESCRIPTION_NAME, __scopeFormField);
  const partId = id ?? formDescriptionId;

  useMountedFormPart(setDescriptionId, partId);

  return (
    <p className={cn("text-xs text-muted-foreground", className)} data-slot="form-description" id={partId} {...props} />
  );
}

// ── Component: FormMessage ───────────────────────────────────────────────────────────────────────────────────────────

const FORM_MESSAGE_NAME = "FormMessage";

/**
 * @since 0.3.16-canary.0
 */
type FormMessageProps = ComponentProps<"p">;

/**
 * @since 0.3.16-canary.0
 */
function FormMessage({
  __scopeFormField,
  children,
  className,
  id,
  ...props
}: ScopedProps<FormMessageProps>): ReactNode {
  const { error, formMessageId } = useFormItem(FORM_MESSAGE_NAME, __scopeFormField);
  const { setMessageId } = useFormItemContext(FORM_MESSAGE_NAME, __scopeFormField);
  const body = error?.message ?? children;
  const partId = id ?? formMessageId;

  useMountedFormPart(setMessageId, body ? partId : undefined);

  if (!body) {
    return null;
  }

  return (
    <p
      className={cn("text-xs", error?.message ? "font-medium text-destructive" : "text-muted-foreground", className)}
      data-slot="form-message"
      id={partId}
      role={error?.message ? "alert" : undefined}
      {...props}
    >
      {body}
    </p>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export type {
  FormControlProps,
  FormDescriptionProps,
  FormFieldProps,
  FormItemProps,
  FormLabelProps,
  FormMessageProps,
  FormProps,
};
export { createFormFieldScope, Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage };
