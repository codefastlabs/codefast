import { Field, FieldDescription, FieldLabel } from "@codefast/ui/field";
import { Textarea } from "@codefast/ui/textarea";
import { useId, useState } from "react";

const LIMIT = 160;

export default function TextareaLimit() {
  const id = useId();
  const [bio, setBio] = useState("I draw maps for people who walk, and write about the old paths.");

  return (
    <Field className="w-80">
      <FieldLabel htmlFor={id}>Bio</FieldLabel>
      <Textarea
        aria-describedby={`${id}-count`}
        className="max-h-20"
        id={id}
        maxLength={LIMIT}
        value={bio}
        onChange={(event) => {
          setBio(event.target.value);
        }}
      />
      <FieldDescription id={`${id}-count`}>
        {bio.length} of {LIMIT} characters
      </FieldDescription>
    </Field>
  );
}
