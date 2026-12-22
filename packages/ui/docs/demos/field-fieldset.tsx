import { Checkbox } from "@codefast/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId } from "react";

export default function FieldFieldset() {
  const id = useId();

  return (
    <FieldSet className="w-full max-w-sm">
      <FieldLegend>Billing address</FieldLegend>
      <FieldDescription>Shown on every invoice.</FieldDescription>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-street`}>Street</FieldLabel>
          <Input autoComplete="street-address" id={`${id}-street`} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor={`${id}-city`}>City</FieldLabel>
            <Input autoComplete="address-level2" id={`${id}-city`} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-postal`}>Postal code</FieldLabel>
            <Input autoComplete="postal-code" id={`${id}-postal`} />
          </Field>
        </div>
        <FieldSeparator />
        <Field orientation="horizontal">
          <Checkbox defaultChecked id={`${id}-same`} />
          <FieldLabel htmlFor={`${id}-same`}>Use as the shipping address</FieldLabel>
        </Field>
      </FieldGroup>
    </FieldSet>
  );
}
