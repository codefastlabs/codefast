import { Field, FieldError, FieldLabel } from "@codefast/ui/field";
import { NativeSelect, NativeSelectOption } from "@codefast/ui/native-select";
import { useId } from "react";

export default function NativeSelectStates() {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-wrap items-start gap-8">
      <NativeSelect aria-label="Priority, small" defaultValue="medium" size="sm">
        <NativeSelectOption value="low">Low</NativeSelectOption>
        <NativeSelectOption value="medium">Medium</NativeSelectOption>
        <NativeSelectOption value="high">High</NativeSelectOption>
      </NativeSelect>
      <NativeSelect aria-label="Priority, disabled" defaultValue="medium" disabled>
        <NativeSelectOption value="low">Low</NativeSelectOption>
        <NativeSelectOption value="medium">Medium</NativeSelectOption>
        <NativeSelectOption value="high">High</NativeSelectOption>
      </NativeSelect>
      <Field className="w-fit" data-invalid>
        <FieldLabel htmlFor={id}>Country</FieldLabel>
        <NativeSelect aria-describedby={errorId} aria-invalid defaultValue="" id={id}>
          <NativeSelectOption disabled value="">
            Select a country
          </NativeSelectOption>
          <NativeSelectOption value="ca">Canada</NativeSelectOption>
          <NativeSelectOption value="de">Germany</NativeSelectOption>
          <NativeSelectOption value="jp">Japan</NativeSelectOption>
        </NativeSelect>
        <FieldError id={errorId}>Please select a country.</FieldError>
      </Field>
    </div>
  );
}
