import { Avatar, AvatarFallback } from "@codefast/ui/avatar";
import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Message, MessageAvatar, MessageContent, MessageGroup, MessageHeader } from "@codefast/ui/message";

export default function MessageGroupDemo() {
  return (
    <MessageGroup className="w-80">
      <Message>
        <MessageAvatar>
          <Avatar>
            <AvatarFallback>JR</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Jamal Reid</MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>The design review moved to 3 pm.</BubbleContent>
          </Bubble>
          <Bubble variant="muted">
            <BubbleContent>Same room as last week.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Thanks, I will be there.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}
