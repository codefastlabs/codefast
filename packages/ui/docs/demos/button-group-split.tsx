import { Button } from "@codefast/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@codefast/ui/button-group";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@codefast/ui/dropdown-menu";
import { ChevronDownIcon } from "lucide-react";

export default function ButtonGroupSplit() {
  return (
    <ButtonGroup aria-label="Publish">
      <Button>Publish</Button>
      <ButtonGroupSeparator />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button aria-label="More ways to publish" size="icon">
            <ChevronDownIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          <DropdownMenuItem>Publish tomorrow at 9:00</DropdownMenuItem>
          <DropdownMenuItem>Publish without an email</DropdownMenuItem>
          <DropdownMenuItem>Save as a draft</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}
