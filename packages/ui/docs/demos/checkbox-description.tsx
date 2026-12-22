import { Checkbox } from "@codefast/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@codefast/ui/field";
import { useId } from "react";

export default function CheckboxDescription() {
  const id = useId();

  return (
    <FieldGroup className="w-80">
      <Field orientation="horizontal">
        <Checkbox aria-describedby={`${id}-updates-description`} defaultChecked id={`${id}-updates`} />
        <FieldContent>
          <FieldLabel htmlFor={`${id}-updates`}>Product updates</FieldLabel>
          <FieldDescription id={`${id}-updates-description`}>
            A short email when a feature ships, at most once a week.
          </FieldDescription>
        </FieldContent>
      </Field>
      <Field data-disabled orientation="horizontal">
        <Checkbox aria-describedby={`${id}-sms-description`} disabled id={`${id}-sms`} />
        <FieldContent>
          <FieldLabel htmlFor={`${id}-sms`}>Text messages</FieldLabel>
          <FieldDescription id={`${id}-sms-description`}>Add a phone number to turn these on.</FieldDescription>
        </FieldContent>
      </Field>
    </FieldGroup>
  );
}
