import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId } from "react";

export default function FieldResponsive() {
  const id = useId();

  return (
    <FieldGroup className="max-w-xl">
      <Field orientation="responsive">
        <FieldContent>
          <FieldLabel htmlFor={`${id}-name`}>Workspace name</FieldLabel>
          <FieldDescription id={`${id}-name-help`}>Everyone you invite sees it.</FieldDescription>
        </FieldContent>
        <Input aria-describedby={`${id}-name-help`} defaultValue="Acme" id={`${id}-name`} />
      </Field>
      <FieldSeparator />
      <Field orientation="responsive">
        <FieldContent>
          <FieldLabel htmlFor={`${id}-email`}>Billing email</FieldLabel>
          <FieldDescription id={`${id}-email-help`}>Your invoices go to this address.</FieldDescription>
        </FieldContent>
        <Input
          aria-describedby={`${id}-email-help`}
          autoComplete="email"
          id={`${id}-email`}
          placeholder="you@example.com"
          type="email"
        />
      </Field>
    </FieldGroup>
  );
}
