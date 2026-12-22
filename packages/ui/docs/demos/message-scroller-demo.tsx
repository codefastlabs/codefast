// #region usage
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

const MESSAGES = [
  { id: "m1", mine: false, text: "Did the nightly build pass?" },
  { id: "m2", mine: true, text: "Two tests failed on Windows." },
  { id: "m3", mine: false, text: "The path tests again?" },
  { id: "m4", mine: true, text: "Yes, a backslash in a fixture." },
  { id: "m5", mine: false, text: "Can you push a fix today?" },
  { id: "m6", mine: true, text: "Already up for review." },
] as const;
// #endregion

export default function MessageScrollerDemo() {
  return (
    // #region usage
    <MessageScrollerProvider>
      <MessageScroller className="h-44 w-80 rounded-xl border">
        <MessageScrollerViewport aria-label="Conversation with the build team">
          <MessageScrollerContent className="gap-2 p-3">
            {MESSAGES.map((message) => (
              <MessageScrollerItem key={message.id} messageId={message.id}>
                <Message align={message.mine ? "end" : "start"}>
                  <MessageContent>
                    <Bubble variant={message.mine ? "default" : "muted"}>
                      <BubbleContent>{message.text}</BubbleContent>
                    </Bubble>
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
    // #endregion
  );
}
