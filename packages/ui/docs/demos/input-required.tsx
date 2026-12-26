import { Field, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId } from "react";

export default function InputRequired() {
  const id = useId();

  return (
    <Field className="w-72">
      <FieldLabel className="gap-1" htmlFor={id}>
        Company
        <span aria-hidden className="text-destructive">
          *
        </span>
      </FieldLabel>
      <Input autoComplete="organization" id={id} required />
    </Field>
  );
}
