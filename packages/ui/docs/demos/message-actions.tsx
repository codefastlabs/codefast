import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Button } from "@codefast/ui/button";
import { Message, MessageContent, MessageFooter, MessageGroup, MessageHeader } from "@codefast/ui/message";
import { CopyIcon, RefreshCwIcon, ReplyIcon, SmilePlusIcon, ThumbsUpIcon } from "lucide-react";

export default function MessageActions() {
  return (
    <MessageGroup className="w-80 gap-4">
      <Message>
        <MessageContent>
          <MessageHeader>Jamal Reid</MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>Why does the install fail in CI since this morning?</BubbleContent>
          </Bubble>
          <MessageFooter className="gap-1">
            <Button aria-label="Reply" size="icon-xs" variant="ghost">
              <ReplyIcon />
            </Button>
            <Button aria-label="Add a reaction" size="icon-xs" variant="ghost">
              <SmilePlusIcon />
            </Button>
          </MessageFooter>
        </MessageContent>
      </Message>
      <Message>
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
    </MessageGroup>
  );
}
