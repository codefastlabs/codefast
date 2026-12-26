import { Field, FieldError, FieldLabel } from "@codefast/ui/field";
import { Textarea } from "@codefast/ui/textarea";
import { useId } from "react";

export default function TextareaStates() {
  const id = useId();
  const invalidId = `${id}-invalid`;
  const errorId = `${id}-error`;

  return (
    <div className="flex w-80 flex-col gap-6">
      <Field data-invalid>
        <FieldLabel htmlFor={invalidId}>Reason for refund</FieldLabel>
        <Textarea aria-describedby={errorId} aria-invalid id={invalidId} />
        <FieldError id={errorId}>Please tell us why you want a refund.</FieldError>
      </Field>
      <Textarea aria-label="Notes, disabled" defaultValue="Notes are locked while the order ships." disabled />
    </div>
  );
}
