import { CheckboxGroup, CheckboxGroupItem } from "@codefast/ui/checkbox-group";
import { Field, FieldLabel, FieldLegend, FieldSet } from "@codefast/ui/field";
import { useId } from "react";

export default function CheckboxGroupDisabled() {
  const id = useId();

  return (
    <FieldSet>
      <FieldLegend variant="label">Export formats</FieldLegend>
      <CheckboxGroup defaultValue={["csv"]}>
        <Field orientation="horizontal">
          <CheckboxGroupItem aria-label="CSV" id={`${id}-csv`} value="csv" />
          <FieldLabel htmlFor={`${id}-csv`}>CSV</FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <CheckboxGroupItem aria-label="JSON" id={`${id}-json`} value="json" />
          <FieldLabel htmlFor={`${id}-json`}>JSON</FieldLabel>
        </Field>
        <Field data-disabled orientation="horizontal">
          <CheckboxGroupItem aria-label="Parquet" disabled id={`${id}-parquet`} value="parquet" />
          <FieldLabel htmlFor={`${id}-parquet`}>Parquet, on paid plans</FieldLabel>
        </Field>
      </CheckboxGroup>
    </FieldSet>
  );
}
