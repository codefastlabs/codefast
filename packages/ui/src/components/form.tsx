import { Context } from "radix-ui/internal";
import type * as LabelPrimitive from "radix-ui/label";
import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX, ReactNode } from "react";
import { useCallback, useEffect, useId, useState } from "react";
import type { ControllerProps, FieldError, FieldPath, FieldValues } from "react-hook-form";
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
  formMessageId: string;
  id: string;
  invalid: boolean;
  isDirty: boolean;
  isTouched: boolean;
  isValidating: boolean;
  name: string;
  error?: FieldError;
} {
  const { id, mountedParts } = useFormItemContext(consumerName, scope);
  const { name } = useFormFieldContext(consumerName, scope);
  const { getFieldState } = useFormContext();
  const formState = useFormState({ name });
  const fieldState = getFieldState(name, formState);

  const formDescriptionId = `form-item-description-${id}`;
  const formMessageId = `form-item-message-${id}`;
  const describedByIds = [
    ...(mountedParts.description ? [formDescriptionId] : []),
    ...(mountedParts.message ? [formMessageId] : []),
  ];

  return {
    formDescribedBy: describedByIds.length > 0 ? describedByIds.join(" ") : undefined,
    formDescriptionId,
    formItemId: `form-item-${id}`,
    formMessageId,
    id,
    name,
    ...fieldState,
  };
}

// ── Component: FormField ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FormFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = ControllerProps<TFieldValues, TName>;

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

/** Names the parts of an item that can describe its control. */
type FormItemPart = "description" | "message";

interface FormItemContextValue {
  id: string;
  mountedParts: Readonly<Record<FormItemPart, boolean>>;
  setPartMounted: (part: FormItemPart, isMounted: boolean) => void;
}

const [FormItemContextProvider, useFormItemContext] = createFormFieldContext<FormItemContextValue>(FORM_ITEM_NAME);

/** Reports a part to its item while it is rendered, so the control is never described by an id that is not there. */
function useMountedFormPart(consumerName: string, scope: Context.Scope, part: FormItemPart, isRendered: boolean): void {
  const { setPartMounted } = useFormItemContext(consumerName, scope);

  useEffect(() => {
    if (!isRendered) {
      return;
    }

    setPartMounted(part, true);

    return (): void => {
      setPartMounted(part, false);
    };
  }, [isRendered, part, setPartMounted]);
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
  const [mountedParts, setMountedParts] = useState({ description: false, message: false });
  const setPartMounted = useCallback((part: FormItemPart, isMounted: boolean) => {
    setMountedParts((previous) => ({ ...previous, [part]: isMounted }));
  }, []);

  return (
    <FormItemContextProvider
      id={id}
      mountedParts={mountedParts}
      scope={__scopeFormField}
      setPartMounted={setPartMounted}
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
function FormLabel({ __scopeFormField, ...props }: ScopedProps<FormLabelProps>): JSX.Element {
  const { error, formItemId } = useFormItem(FORM_LABEL_NAME, __scopeFormField);

  return <Label data-invalid={error ? true : undefined} data-slot="form-label" htmlFor={formItemId} {...props} />;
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
function FormControl({ __scopeFormField, ...props }: ScopedProps<FormControlProps>): JSX.Element {
  const { error, formDescribedBy, formItemId } = useFormItem(FORM_CONTROL_NAME, __scopeFormField);

  return (
    <Slot.Root
      aria-describedby={formDescribedBy}
      aria-invalid={Boolean(error)}
      data-slot="form-control"
      id={formItemId}
      {...props}
    />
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
function FormDescription({ __scopeFormField, className, ...props }: ScopedProps<FormDescriptionProps>): JSX.Element {
  const { formDescriptionId } = useFormItem(FORM_DESCRIPTION_NAME, __scopeFormField);

  useMountedFormPart(FORM_DESCRIPTION_NAME, __scopeFormField, "description", true);

  return (
    <p
      className={cn("text-xs text-muted-foreground", className)}
      data-slot="form-description"
      id={formDescriptionId}
      {...props}
    />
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
function FormMessage({ __scopeFormField, children, className, ...props }: ScopedProps<FormMessageProps>): ReactNode {
  const { error, formMessageId } = useFormItem(FORM_MESSAGE_NAME, __scopeFormField);
  const body = error?.message ?? children;

  useMountedFormPart(FORM_MESSAGE_NAME, __scopeFormField, "message", Boolean(body));

  if (!body) {
    return null;
  }

  return (
    <p
      className={cn("text-xs", error?.message ? "font-medium text-destructive" : "text-muted-foreground", className)}
      data-slot="form-message"
      id={formMessageId}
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
