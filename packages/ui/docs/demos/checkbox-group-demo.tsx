// #region usage
import { CheckboxGroup, CheckboxGroupItem } from "@codefast/ui/checkbox-group";
import { Field, FieldLabel, FieldLegend, FieldSet } from "@codefast/ui/field";
import { useId } from "react";

const CHANNELS = [
  { label: "Email", value: "email" },
  { label: "Push notifications", value: "push" },
  { label: "Text messages", value: "sms" },
] as const;
// #endregion

export default function CheckboxGroupDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <FieldSet>
      <FieldLegend variant="label">Notify me by</FieldLegend>
      <CheckboxGroup defaultValue={["email"]} name="channels">
        {CHANNELS.map((channel) => (
          <Field key={channel.value} orientation="horizontal">
            <CheckboxGroupItem aria-label={channel.label} id={`${id}-${channel.value}`} value={channel.value} />
            <FieldLabel htmlFor={`${id}-${channel.value}`}>{channel.label}</FieldLabel>
          </Field>
        ))}
      </CheckboxGroup>
    </FieldSet>
    // #endregion
  );
}
