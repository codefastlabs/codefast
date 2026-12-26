import { Field, FieldError, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId } from "react";

export default function InputStates() {
  const id = useId();

  return (
    <div className="flex flex-wrap gap-6">
      <Field className="w-56" data-invalid>
        <FieldLabel htmlFor={`${id}-email`}>Email</FieldLabel>
        <Input aria-describedby={`${id}-error`} aria-invalid defaultValue="ada@" id={`${id}-email`} type="email" />
        <FieldError id={`${id}-error`}>Enter a full email address.</FieldError>
      </Field>
      <Field className="w-56" data-disabled>
        <FieldLabel htmlFor={`${id}-team`}>Team</FieldLabel>
        <Input defaultValue="Design" disabled id={`${id}-team`} />
      </Field>
    </div>
  );
}
