import { Field, FieldDescription, FieldError, FieldLabel } from "@codefast/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, REGEXP_ONLY_DIGITS } from "@codefast/ui/input-otp";
import { useId } from "react";

export default function InputOtpWrongCode() {
  const id = useId();
  const noteId = `${id}-note`;
  const errorId = `${id}-error`;

  return (
    <Field className="w-fit" data-invalid>
      <FieldLabel htmlFor={id}>Verification code</FieldLabel>
      <InputOTP
        aria-describedby={`${noteId} ${errorId}`}
        aria-invalid
        defaultValue="402913"
        id={id}
        maxLength={6}
        pattern={REGEXP_ONLY_DIGITS}
      >
        <InputOTPGroup>
          <InputOTPSlot index={0} />
          <InputOTPSlot index={1} />
          <InputOTPSlot index={2} />
        </InputOTPGroup>
        <InputOTPSeparator />
        <InputOTPGroup>
          <InputOTPSlot index={3} />
          <InputOTPSlot index={4} />
          <InputOTPSlot index={5} />
        </InputOTPGroup>
      </InputOTP>
      <FieldDescription id={noteId}>Six digits, sent to ada@example.com.</FieldDescription>
      <FieldError id={errorId}>That code is wrong or out of date.</FieldError>
    </Field>
  );
}
