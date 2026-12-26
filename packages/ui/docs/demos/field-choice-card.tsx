import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@codefast/ui/field";
import { Switch } from "@codefast/ui/switch";

export default function FieldChoiceCard() {
  return (
    <FieldLabel className="max-w-sm">
      <Field orientation="horizontal">
        <FieldContent>
          <FieldTitle>Two-factor authentication</FieldTitle>
          <FieldDescription>Ask for a code from your authenticator app at every sign-in.</FieldDescription>
        </FieldContent>
        <Switch defaultChecked />
      </Field>
    </FieldLabel>
  );
}
