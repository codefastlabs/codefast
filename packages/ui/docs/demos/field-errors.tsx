import { Field, FieldError, FieldLabel } from "@codefast/ui/field";
import { InputPassword } from "@codefast/ui/input-password";
import { useId } from "react";

const ERRORS = [{ message: "Use at least 12 characters." }, { message: "Add a number or a symbol." }] as const;

export default function FieldErrors() {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <Field className="w-72" data-invalid>
      <FieldLabel htmlFor={id}>New password</FieldLabel>
      <InputPassword aria-describedby={errorId} aria-invalid defaultValue="sunrise" id={id} />
      <FieldError errors={[...ERRORS]} id={errorId} />
    </Field>
  );
}
