import { Button } from "@codefast/ui/button";
import { ButtonGroup, ButtonGroupText } from "@codefast/ui/button-group";
import { Input } from "@codefast/ui/input";
import { useId } from "react";

export default function ButtonGroupInput() {
  const id = useId();

  return (
    <ButtonGroup className="w-80">
      <ButtonGroupText asChild>
        <label htmlFor={id}>https://</label>
      </ButtonGroupText>
      <Input id={id} placeholder="example.com" />
      <Button variant="outline">Check</Button>
    </ButtonGroup>
  );
}
