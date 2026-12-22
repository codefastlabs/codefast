import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@codefast/ui/field";
import { Switch } from "@codefast/ui/switch";
import { useId } from "react";

export default function FieldChoiceCard() {
  const id = useId();

  return (
    <FieldLabel className="max-w-sm" htmlFor={id}>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldTitle>Two-factor authentication</FieldTitle>
          <FieldDescription>Ask for a code from your authenticator app at every sign-in.</FieldDescription>
        </FieldContent>
        <Switch defaultChecked id={id} />
      </Field>
    </FieldLabel>
  );
}
