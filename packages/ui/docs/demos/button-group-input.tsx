import { Button } from "@codefast/ui/button";
import { ButtonGroup, ButtonGroupText } from "@codefast/ui/button-group";
import { Field, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId } from "react";

export default function ButtonGroupInput() {
  const id = useId();

  return (
    <Field className="w-80">
      <FieldLabel htmlFor={id}>Website</FieldLabel>
      <ButtonGroup>
        <ButtonGroupText>https://</ButtonGroupText>
        <Input id={id} placeholder="example.com" />
        <Button variant="outline">Check</Button>
      </ButtonGroup>
    </Field>
  );
}
