import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@codefast/ui/input-group";
import { CopyIcon, InfoIcon } from "lucide-react";

export default function InputGroupButtons() {
  return (
    <div className="flex w-80 flex-col gap-4">
      <InputGroup>
        <InputGroupInput aria-label="Invite link" defaultValue="https://example.com/invite/k3x9" readOnly />
        <InputGroupAddon align="inline-end">
          <InputGroupButton aria-label="Copy link" size="icon-xs">
            <CopyIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Coupon code" placeholder="Coupon code" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton variant="secondary">Apply</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <InputGroupButton aria-label="About API keys" size="icon-xs">
            <InfoIcon />
          </InputGroupButton>
        </InputGroupAddon>
        <InputGroupInput aria-label="API key" placeholder="sk-…" />
      </InputGroup>
    </div>
  );
}
