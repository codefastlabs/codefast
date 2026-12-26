import { useCopyToClipboard } from "@codefast/ui/hooks/use-copy-to-clipboard";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@codefast/ui/input-group";
import { CheckIcon, CopyIcon, InfoIcon } from "lucide-react";

const INVITE_LINK = "https://example.com/invite/k3x9";

export default function InputGroupButtons() {
  const { copyToClipboard, isCopied } = useCopyToClipboard();

  return (
    <div className="flex w-80 flex-col gap-4">
      <InputGroup>
        <InputGroupInput aria-label="Invite link" readOnly value={INVITE_LINK} />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            aria-label={isCopied ? "Copied" : "Copy link"}
            size="icon-xs"
            onClick={() => {
              void copyToClipboard(INVITE_LINK);
            }}
          >
            {isCopied ? <CheckIcon /> : <CopyIcon />}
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
