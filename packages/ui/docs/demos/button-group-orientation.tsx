import { Button } from "@codefast/ui/button";
import { ButtonGroup } from "@codefast/ui/button-group";
import { MinusIcon, PlusIcon } from "lucide-react";

export default function ButtonGroupOrientation() {
  return (
    <ButtonGroup aria-label="Zoom" orientation="vertical">
      <Button aria-label="Zoom in" size="icon" variant="outline">
        <PlusIcon />
      </Button>
      <Button aria-label="Zoom out" size="icon" variant="outline">
        <MinusIcon />
      </Button>
    </ButtonGroup>
  );
}
