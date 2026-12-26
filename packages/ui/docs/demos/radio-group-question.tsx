import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@codefast/ui/field";
import { RadioGroup, RadioGroupItem } from "@codefast/ui/radio-group";
import { useId } from "react";

const PERIODS = [
  { label: "Monthly", price: "$12 a month", value: "monthly" },
  { label: "Yearly", price: "$120 a year", value: "yearly" },
] as const;

export default function RadioGroupQuestion() {
  const id = useId();
  const questionId = `${id}-question`;
  const noteId = `${id}-note`;

  return (
    <FieldSet>
      <FieldLegend id={questionId} variant="label">
        Billing period
      </FieldLegend>
      <FieldDescription id={noteId}>You can change it later.</FieldDescription>
      <RadioGroup aria-describedby={noteId} aria-labelledby={questionId} className="gap-3" defaultValue="monthly">
        {PERIODS.map((period) => {
          const itemId = `${id}-${period.value}`;

          return (
            <Field key={period.value} orientation="horizontal">
              <RadioGroupItem aria-describedby={`${itemId}-price`} id={itemId} value={period.value} />
              <FieldContent>
                <FieldLabel htmlFor={itemId}>{period.label}</FieldLabel>
                <FieldDescription id={`${itemId}-price`}>{period.price}</FieldDescription>
              </FieldContent>
            </Field>
          );
        })}
      </RadioGroup>
    </FieldSet>
  );
}
