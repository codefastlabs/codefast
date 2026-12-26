import { Field, FieldError, FieldLabel } from "@codefast/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@codefast/ui/select";
import { useId } from "react";

export default function SelectInvalid() {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <Field className="w-56" data-invalid>
      <FieldLabel htmlFor={id}>Fruit</FieldLabel>
      <Select>
        <SelectTrigger aria-describedby={errorId} aria-invalid id={id}>
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
        </SelectContent>
      </Select>
      <FieldError id={errorId}>Please select a fruit.</FieldError>
    </Field>
  );
}
