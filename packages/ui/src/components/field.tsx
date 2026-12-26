import type { ComponentProps, JSX, ReactNode } from "react";
import { useMemo } from "react";

import { Label } from "#components/label";
import { Separator } from "#components/separator";
import { cn } from "#lib/utils";
import type { FieldVariants } from "#variants/field";
import { fieldVariants } from "#variants/field";

// ── Component: FieldSet ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FieldSetProps = ComponentProps<"fieldset">;

/**
 * @since 0.3.16-canary.0
 */
function FieldSet({ className, ...props }: FieldSetProps): JSX.Element {
  return (
    <fieldset
      className={cn(
        "flex flex-col gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3",
        className,
      )}
      data-slot="field-set"
      {...props}
    />
  );
}

// ── Component: FieldLegend ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface FieldLegendProps extends ComponentProps<"legend"> {
  /**
   * The size of the text: a section heading, or the size of a field label.
   *
   * @defaultValue `"legend"`
   */
  variant?: "label" | "legend";
}

/**
 * @since 0.3.16-canary.0
 */
function FieldLegend({ className, variant = "legend", ...props }: FieldLegendProps): JSX.Element {
  return (
    <legend
      className={cn("mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base", className)}
      data-slot="field-legend"
      data-variant={variant}
      {...props}
    />
  );
}

// ── Component: FieldGroup ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FieldGroupProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function FieldGroup({ className, ...props }: FieldGroupProps): JSX.Element {
  return (
    <div
      className={cn(
        "group/field-group @container/field-group flex w-full flex-col gap-5 data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4",
        className,
      )}
      data-slot="field-group"
      {...props}
    />
  );
}

// ── Component: Field ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface FieldProps extends ComponentProps<"div">, FieldVariants {
  /**
   * Whether the label sits above the control, beside it (`horizontal`), or beside it once the `FieldGroup` is 28rem
   * wide (`responsive`).
   *
   * @defaultValue `"vertical"`
   */
  orientation?: FieldVariants["orientation"];
}

/**
 * @since 0.3.16-canary.0
 */
function Field({ className, orientation = "vertical", ...props }: FieldProps): JSX.Element {
  const isNamed = props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined;

  return (
    <div
      className={fieldVariants({ className, orientation })}
      data-orientation={orientation}
      data-slot="field"
      // Chrome takes no text from a group in a label, which would leave the control of a card without a name.
      role={isNamed ? "group" : undefined}
      {...props}
    />
  );
}

// ── Component: FieldContent ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FieldContentProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function FieldContent({ className, ...props }: FieldContentProps): JSX.Element {
  return (
    <div
      className={cn("group/field-content flex flex-1 flex-col gap-0.5 leading-snug", className)}
      data-slot="field-content"
      {...props}
    />
  );
}

// ── Component: FieldLabel ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FieldLabelProps = ComponentProps<typeof Label>;

/**
 * @since 0.3.16-canary.0
 */
function FieldLabel({ className, ...props }: FieldLabelProps): JSX.Element {
  return (
    <Label
      className={cn(
        "group/field-label peer/field-label flex w-fit gap-2 leading-snug group-data-disabled/field:opacity-50 has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border *:data-[slot=field]:p-2.5 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10",
        "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
        className,
      )}
      data-slot="field-label"
      {...props}
    />
  );
}

// ── Component: FieldTitle ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FieldTitleProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function FieldTitle({ className, ...props }: FieldTitleProps): JSX.Element {
  return (
    <div
      className={cn(
        "flex w-fit items-center gap-2 text-sm font-medium group-data-disabled/field:opacity-50",
        className,
      )}
      data-slot="field-label"
      {...props}
    />
  );
}

// ── Component: FieldDescription ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type FieldDescriptionProps = ComponentProps<"p">;

/**
 * @since 0.3.16-canary.0
 */
function FieldDescription({ className, ...props }: FieldDescriptionProps): JSX.Element {
  return (
    <p
      className={cn(
        "text-start text-sm leading-normal font-normal text-muted-foreground group-has-data-horizontal/field:text-balance [[data-variant=legend]+&]:-mt-1.5",
        "last:mt-0 nth-last-2:-mt-1",
        "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className,
      )}
      data-slot="field-description"
      {...props}
    />
  );
}

// ── Component: FieldSeparator ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface FieldSeparatorProps extends ComponentProps<"div"> {
  /**
   * A word to show in the middle of the line, such as "or".
   */
  children?: ComponentProps<"span">["children"];
}

/**
 * @since 0.3.16-canary.0
 */
function FieldSeparator({ children, className, ...props }: FieldSeparatorProps): JSX.Element {
  const hasContent = Boolean(children);

  return (
    <div
      className={cn("relative -my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2", className)}
      data-content={hasContent}
      data-slot="field-separator"
      {...props}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {hasContent ? (
        <span
          className="relative mx-auto block w-fit bg-background px-2 text-muted-foreground"
          data-slot="field-separator-content"
        >
          {children}
        </span>
      ) : null}
    </div>
  );
}

// ── Component: FieldError ────────────────────────────────────────────────────────────────────────────────────────────

interface FieldErrorMessage {
  message?: string;
}

/**
 * @since 0.3.16-canary.0
 */
interface FieldErrorProps extends ComponentProps<"div"> {
  /**
   * The messages to show, each once; two or more become a list. Children win over it.
   */
  errors?: Array<FieldErrorMessage | undefined>;
}

/**
 * @since 0.3.16-canary.0
 */
function FieldError({ children, className, errors, ...props }: FieldErrorProps): JSX.Element | null {
  const fallbackContent = useMemo<ReactNode>(() => {
    const messages = [...new Set(errors?.flatMap((error) => (error?.message ? [error.message] : [])))];

    if (messages.length < 2) {
      return messages[0];
    }

    return (
      <ul className="ms-4 flex list-disc flex-col gap-1">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    );
  }, [errors]);

  const content = children ?? fallbackContent;

  if (content === null || content === undefined || content === false) {
    return null;
  }

  return (
    <div
      className={cn("text-sm font-normal text-destructive", className)}
      data-slot="field-error"
      role="alert"
      {...props}
    >
      {content}
    </div>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
};

export type {
  FieldContentProps,
  FieldDescriptionProps,
  FieldErrorProps,
  FieldGroupProps,
  FieldLabelProps,
  FieldLegendProps,
  FieldProps,
  FieldSeparatorProps,
  FieldSetProps,
  FieldTitleProps,
};
