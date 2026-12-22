import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@codefast/ui/input-group";
import { ArrowUpIcon, PaperclipIcon } from "lucide-react";

export default function InputGroupTextareaDemo() {
  return (
    <InputGroup className="w-80">
      <InputGroupTextarea aria-label="Message" placeholder="Write a message…" />
      <InputGroupAddon align="block-end">
        <InputGroupButton aria-label="Attach a file" size="icon-xs">
          <PaperclipIcon />
        </InputGroupButton>
        <InputGroupButton aria-label="Send" className="ms-auto rounded-full" size="icon-xs" variant="default">
          <ArrowUpIcon />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
