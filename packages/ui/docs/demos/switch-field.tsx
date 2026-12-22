import { Field, FieldContent, FieldDescription, FieldLabel } from "@codefast/ui/field";
import { Switch } from "@codefast/ui/switch";
import { useId } from "react";

export default function SwitchField() {
  const id = useId();
  const descriptionId = `${id}-description`;

  return (
    <Field className="max-w-sm" orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor={id}>Share usage data</FieldLabel>
        <FieldDescription id={descriptionId}>Send anonymous crash reports and usage counts.</FieldDescription>
      </FieldContent>
      <Switch aria-describedby={descriptionId} id={id} />
    </Field>
  );
}
