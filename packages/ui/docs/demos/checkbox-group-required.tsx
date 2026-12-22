import { CheckboxGroup, CheckboxGroupItem } from "@codefast/ui/checkbox-group";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@codefast/ui/field";
import { useId, useState } from "react";

const DAYS = [
  { label: "Mon", value: "monday" },
  { label: "Tue", value: "tuesday" },
  { label: "Wed", value: "wednesday" },
  { label: "Thu", value: "thursday" },
  { label: "Fri", value: "friday" },
] as const;

export default function CheckboxGroupRequired() {
  const id = useId();
  const [days, setDays] = useState<Array<string> | undefined>(["monday", "wednesday"]);

  return (
    <FieldSet>
      <FieldLegend variant="label">Delivery days</FieldLegend>
      <FieldDescription>At least one day stays selected.</FieldDescription>
      <CheckboxGroup
        className="flex flex-wrap gap-4"
        orientation="horizontal"
        required
        value={days}
        onValueChange={setDays}
      >
        {DAYS.map((day) => (
          <Field key={day.value} className="w-auto" orientation="horizontal">
            <CheckboxGroupItem aria-label={day.label} id={`${id}-${day.value}`} value={day.value} />
            <FieldLabel htmlFor={`${id}-${day.value}`}>{day.label}</FieldLabel>
          </Field>
        ))}
      </CheckboxGroup>
    </FieldSet>
  );
}
