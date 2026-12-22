import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Button } from "@codefast/ui/button";
import { Message, MessageContent, MessageFooter, MessageHeader } from "@codefast/ui/message";
import { CopyIcon, RefreshCwIcon, ThumbsUpIcon } from "lucide-react";

export default function MessageActions() {
  return (
    <Message className="w-80">
      <MessageContent>
        <MessageHeader>Assistant</MessageHeader>
        <Bubble variant="ghost">
          <BubbleContent>
            The error comes from a lockfile written by a newer package manager. Update the package manager in CI, then
            run the install again.
          </BubbleContent>
        </Bubble>
        <MessageFooter className="gap-1">
          <Button aria-label="Copy" size="icon-xs" variant="ghost">
            <CopyIcon />
          </Button>
          <Button aria-label="Regenerate" size="icon-xs" variant="ghost">
            <RefreshCwIcon />
          </Button>
          <Button aria-label="Good answer" size="icon-xs" variant="ghost">
            <ThumbsUpIcon />
          </Button>
        </MessageFooter>
      </MessageContent>
    </Message>
  );
}
