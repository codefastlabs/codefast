import { Checkbox } from "@codefast/ui/checkbox";
import { Field, FieldContent, FieldError, FieldLabel } from "@codefast/ui/field";
import { useId } from "react";

export default function CheckboxInvalid() {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <Field className="w-80" data-invalid orientation="horizontal">
      <Checkbox aria-describedby={errorId} aria-invalid id={id} />
      <FieldContent>
        <FieldLabel htmlFor={id}>I agree to the terms of service</FieldLabel>
        <FieldError id={errorId}>Accept the terms to create an account.</FieldError>
      </FieldContent>
    </Field>
  );
}
