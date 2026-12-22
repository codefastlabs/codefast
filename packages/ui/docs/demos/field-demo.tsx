// #region usage
import { Field, FieldDescription, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId } from "react";
// #endregion

export default function FieldDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <Field className="w-72">
      <FieldLabel htmlFor={id}>Username</FieldLabel>
      <Input aria-describedby={`${id}-description`} id={id} placeholder="ada" />
      <FieldDescription id={`${id}-description`}>Letters, numbers and dashes only.</FieldDescription>
    </Field>
    // #endregion
  );
}
