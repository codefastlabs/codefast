import { Field, FieldDescription, FieldLabel } from "@codefast/ui/field";
import { Textarea } from "@codefast/ui/textarea";
import { useId } from "react";

export default function TextareaField() {
  const id = useId();
  const descriptionId = `${id}-description`;

  return (
    <Field className="w-80">
      <FieldLabel htmlFor={id}>Bio</FieldLabel>
      <Textarea aria-describedby={descriptionId} id={id} placeholder="Tell us a little about yourself." />
      <FieldDescription id={descriptionId}>The box grows as you type. Shown on your public profile.</FieldDescription>
    </Field>
  );
}
