import { Button } from "@codefast/ui/button";
import { Kbd, KbdGroup } from "@codefast/ui/kbd";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@codefast/ui/tooltip";
import { SaveIcon } from "lucide-react";

export default function KbdTooltip() {
  return (
    <TooltipProvider>
      <Tooltip defaultOpen>
        <TooltipTrigger asChild>
          <Button aria-label="Save" size="icon" variant="outline">
            <SaveIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          Save
          <KbdGroup>
            <Kbd>Ctrl</Kbd>
            <Kbd>S</Kbd>
          </KbdGroup>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
