import { Bubble, BubbleContent, BubbleGroup } from "@codefast/ui/bubble";
import { Message, MessageContent, MessageGroup, MessageHeader } from "@codefast/ui/message";

export default function BubbleGroupDemo() {
  return (
    <MessageGroup className="w-80 gap-4">
      <Message>
        <MessageContent>
          <MessageHeader>Sofia Novak</MessageHeader>
          <BubbleGroup>
            <Bubble variant="muted">
              <BubbleContent>We start at nine tomorrow.</BubbleContent>
            </Bubble>
            <Bubble variant="muted">
              <BubbleContent>Can you bring the projector, and the long cable for it?</BubbleContent>
            </Bubble>
          </BubbleGroup>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <BubbleGroup>
            <Bubble>
              <BubbleContent>Thanks, I will be there.</BubbleContent>
            </Bubble>
            <Bubble>
              <BubbleContent>Both are in my bag.</BubbleContent>
            </Bubble>
          </BubbleGroup>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}
