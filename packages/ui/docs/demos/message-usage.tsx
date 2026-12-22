// #region usage
import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Message, MessageContent } from "@codefast/ui/message";
// #endregion

export default function MessageUsage() {
  return (
    // #region usage
    <Message>
      <MessageContent>
        <Bubble>
          <BubbleContent>Can you share the error?</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
    // #endregion
  );
}
