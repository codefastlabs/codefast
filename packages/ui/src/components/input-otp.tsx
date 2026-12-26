import { OTPInput, OTPInputContext } from "input-otp";
import { MinusIcon } from "lucide-react";
import { useComposedRefs } from "radix-ui/internal";
import type { ComponentProps, JSX } from "react";
import { use, useEffect, useRef, useState } from "react";

import { cn } from "#lib/utils";

// ── Component: InputOtp ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @remarks A type alias, since input-otp's props are a union over `render` and `children` that only `&` distributes
 * into.
 *
 * @since 0.3.16-canary.0
 */
type InputOTPProps = ComponentProps<typeof OTPInput> & {
  /**
   * The code at first, when `value` does not decide it. A form reset goes back to it.
   */
  defaultValue?: ComponentProps<typeof OTPInput>["defaultValue"];

  /**
   * How many characters the code has. Draw one `InputOTPSlot` for each.
   */
  maxLength: ComponentProps<typeof OTPInput>["maxLength"];

  /**
   * Called with the whole code, a string, each time it changes.
   */
  onChange?: ComponentProps<typeof OTPInput>["onChange"];

  /**
   * Called with the code each time it changes and fills every slot.
   */
  onComplete?: ComponentProps<typeof OTPInput>["onComplete"];

  /**
   * Changes pasted text before it goes in. The default drops spaces and dashes, so `123-456` fills six slots.
   */
  pasteTransformer?: ComponentProps<typeof OTPInput>["pasteTransformer"];

  /**
   * The regular expression the code must match at every length: a key or a paste that breaks it is refused.
   */
  pattern?: ComponentProps<typeof OTPInput>["pattern"];

  /**
   * The code, for an app that keeps it itself.
   */
  value?: ComponentProps<typeof OTPInput>["value"];
};

/**
 * Drops what would take a slot and is not part of a code: the dash or space it is read with, as in `123-456`, and the
 * characters without a width that a mail puts between digits to keep a phone from linking them.
 */
function dropSpacesAndDashes(pasted: string): string {
  return pasted.replaceAll(/[\s\p{Dash}\p{Default_Ignorable_Code_Point}]/gu, "");
}

/**
 * @since 0.3.16-canary.0
 */
function InputOTP({
  className,
  containerClassName,
  defaultValue,
  maxLength,
  onChange,
  onComplete,
  pasteTransformer = dropSpacesAndDashes,
  ref,
  value,
  ...props
}: InputOTPProps): JSX.Element {
  // input-otp hands a `defaultValue` on to an input that it gives a `value` too, which React logs as an error.
  const defaultCode = String(defaultValue ?? "");
  const [ownCode, setOwnCode] = useState(defaultCode);
  const isControlled = value !== undefined;
  const code = value ?? ownCode;
  const lastCodeRef = useRef(code);

  const inputRef = useRef<HTMLInputElement>(null);
  const composedRef = useComposedRefs(ref, inputRef);

  const handleChange = (nextCode: string): void => {
    onChange?.(nextCode);
    setOwnCode(nextCode);
  };

  /**
   * Transforms pasted text, and lets a whole code replace the one that is there: input-otp pastes over the selection,
   * in a full code its last slot alone, and reads that after this call.
   */
  const handlePastedText = (pasted: string): string => {
    const input = inputRef.current;
    const text = pasteTransformer(pasted);
    const nextCode = text.slice(0, maxLength);
    const isWhole = nextCode.length === maxLength && (!props.pattern || new RegExp(props.pattern).test(nextCode));

    if (isWhole) {
      input?.setSelectionRange(0, input.value.length);
    }

    return text;
  };

  // input-otp calls `onComplete` only for a code that had an empty slot, so an app would not check one that replaces
  // another.
  useEffect(() => {
    if (code !== lastCodeRef.current && code.length === maxLength) {
      onComplete?.(code);
    }

    lastCodeRef.current = code;
  }, [code, maxLength, onComplete]);

  useEffect(() => {
    const form = inputRef.current?.form;

    const handleReset = (): void => {
      if (isControlled || ownCode === defaultCode) {
        return;
      }

      onChange?.(defaultCode);
      setOwnCode(defaultCode);
    };

    form?.addEventListener("reset", handleReset);

    return (): void => {
      form?.removeEventListener("reset", handleReset);
    };
  }, [defaultCode, isControlled, onChange, ownCode]);

  return (
    <OTPInput
      ref={composedRef}
      className={cn("disabled:cursor-not-allowed", className)}
      containerClassName={cn("group/input-otp flex items-center gap-2 has-disabled:opacity-50", containerClassName)}
      data-slot="input-otp"
      maxLength={maxLength}
      // With a transformer, input-otp pastes into a read-only code too.
      {...(props.readOnly ? {} : { pasteTransformer: handlePastedText })}
      spellCheck={false}
      value={code}
      onChange={handleChange}
      {...props}
    />
  );
}

// ── Component: InputOTPGroup ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type InputOTPGroupProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function InputOTPGroup({ className, ...props }: InputOTPGroupProps): JSX.Element {
  return (
    <div
      className={cn(
        "flex items-center rounded-lg group-has-[input[aria-invalid=true]]/input-otp:border-destructive group-has-[input[aria-invalid=true]]/input-otp:ring-3 group-has-[input[aria-invalid=true]]/input-otp:ring-destructive/20 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 dark:group-has-[input[aria-invalid=true]]/input-otp:ring-destructive/40 dark:has-aria-invalid:ring-destructive/40",
        className,
      )}
      data-slot="input-otp-group"
      role="group"
      {...props}
    />
  );
}

// ── Component: InputOTPSlot ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface InputOTPSlotProps extends ComponentProps<"div"> {
  /**
   * Which character of the code the slot shows, counting from 0.
   */
  index: number;
}

/**
 * @since 0.3.16-canary.0
 */
function InputOTPSlot({ className, index, ...props }: InputOTPSlotProps): JSX.Element {
  const inputOTPContext = use(OTPInputContext);
  const slot = inputOTPContext.slots[index];
  if (slot === undefined) {
    throw new Error(`InputOTPSlot: no slot at index ${index}`);
  }
  const { char, hasFakeCaret, isActive, placeholderChar } = slot;

  return (
    <div
      className={cn(
        "relative flex size-8 items-center justify-center border-y border-e border-control text-sm shadow-xs transition-all outline-none group-has-[input[aria-invalid=true]]/input-otp:border-destructive first:rounded-s-lg first:border-s last:rounded-e-lg aria-invalid:border-destructive data-[active=true]:z-10 data-[active=true]:outline-2 data-[active=true]:outline-offset-2 data-[active=true]:outline-ring data-[active=true]:outline-solid data-[active=true]:aria-invalid:border-destructive data-[active=true]:aria-invalid:ring-destructive/20 dark:bg-input/30 dark:data-[active=true]:aria-invalid:ring-destructive/40",
        className,
      )}
      data-active={isActive}
      data-slot="input-otp-slot"
      {...props}
    >
      {char ?? (placeholderChar === null ? null : <span className="text-muted-foreground">{placeholderChar}</span>)}
      {hasFakeCaret ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-px animate-caret-blink bg-foreground animation-duration-1000" />
        </div>
      ) : null}
    </div>
  );
}

// ── Component: InputOTPSeparator ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type InputOTPSeparatorProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function InputOTPSeparator({ className, ...props }: InputOTPSeparatorProps): JSX.Element {
  return (
    <div
      className={cn("flex items-center [&_svg:not([class*='size-'])]:size-4", className)}
      data-slot="input-otp-separator"
      role="separator"
      {...props}
    >
      <MinusIcon />
    </div>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { REGEXP_ONLY_CHARS, REGEXP_ONLY_DIGITS, REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp";
export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
export type { InputOTPGroupProps, InputOTPProps, InputOTPSeparatorProps, InputOTPSlotProps };
