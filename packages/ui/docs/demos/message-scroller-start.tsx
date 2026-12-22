import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Message, MessageContent } from "@codefast/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@codefast/ui/message-scroller";

const STEPS = [
  "Welcome to the team workspace.",
  "Pinned: read the onboarding guide first.",
  "Then ask for access to the staging cluster.",
  "Your laptop arrives on Monday.",
  "Setup help is in the #it channel.",
  "Lunch with the team is on Wednesday.",
] as const;

export default function MessageScrollerStart() {
  return (
    <MessageScrollerProvider defaultScrollPosition="start">
      <MessageScroller className="h-44 w-80 rounded-xl border">
        <MessageScrollerViewport aria-label="Onboarding messages">
          <MessageScrollerContent className="gap-2 p-3">
            {STEPS.map((text) => (
              <MessageScrollerItem key={text} messageId={text}>
                <Message>
                  <MessageContent>
                    <Bubble variant="muted">
                      <BubbleContent>{text}</BubbleContent>
                    </Bubble>
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton direction="start" />
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
