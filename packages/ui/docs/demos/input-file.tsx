import { Field, FieldDescription, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId } from "react";

export default function InputFile() {
  const id = useId();

  return (
    <Field className="w-72">
      <FieldLabel htmlFor={id}>Profile picture</FieldLabel>
      <Input accept="image/png, image/jpeg" aria-describedby={`${id}-description`} id={id} type="file" />
      <FieldDescription id={`${id}-description`}>A PNG or JPEG file.</FieldDescription>
    </Field>
  );
}
