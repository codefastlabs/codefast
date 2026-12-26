import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Button } from "@codefast/ui/button";
import { Message, MessageContent, MessageFooter } from "@codefast/ui/message";

export default function MessageFailed() {
  return (
    <Message align="end" className="w-80">
      <MessageContent>
        <Bubble>
          <BubbleContent>I am on the train. See you at ten.</BubbleContent>
        </Bubble>
        <MessageFooter className="gap-2">
          <span className="text-destructive">Not sent</span>
          <Button className="h-auto p-0 text-xs" variant="link">
            Try again
          </Button>
        </MessageFooter>
      </MessageContent>
    </Message>
  );
}
