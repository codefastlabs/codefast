import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@codefast/ui/field";
import { Switch } from "@codefast/ui/switch";
import { useId } from "react";

export default function FieldChoiceCard() {
  const id = useId();
  const titleId = `${id}-title`;
  const helpId = `${id}-help`;

  return (
    <FieldLabel className="max-w-sm" htmlFor={id}>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldTitle id={titleId}>Two-factor authentication</FieldTitle>
          <FieldDescription id={helpId}>Ask for a code from your authenticator app at every sign-in.</FieldDescription>
        </FieldContent>
        <Switch aria-describedby={helpId} aria-labelledby={titleId} defaultChecked id={id} />
      </Field>
    </FieldLabel>
  );
}
