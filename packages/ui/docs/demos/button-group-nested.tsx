import { Button } from "@codefast/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@codefast/ui/button-group";
import { ArrowLeftIcon, ArrowRightIcon, CopyIcon, ScissorsIcon } from "lucide-react";

export default function ButtonGroupNested() {
  return (
    <ButtonGroup aria-label="Editor toolbar">
      <ButtonGroup aria-label="History">
        <Button aria-label="Back" size="icon" variant="outline">
          <ArrowLeftIcon className="rtl:rotate-180" />
        </Button>
        <Button aria-label="Forward" size="icon" variant="outline">
          <ArrowRightIcon className="rtl:rotate-180" />
        </Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Clipboard">
        <Button variant="secondary">
          <ScissorsIcon data-icon="inline-start" />
          Cut
        </Button>
        <ButtonGroupSeparator />
        <Button variant="secondary">
          <CopyIcon data-icon="inline-start" />
          Copy
        </Button>
      </ButtonGroup>
    </ButtonGroup>
  );
}
