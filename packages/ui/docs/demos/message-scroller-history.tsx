import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Button } from "@codefast/ui/button";
import { Marker, MarkerContent } from "@codefast/ui/marker";
import { Message, MessageContent } from "@codefast/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@codefast/ui/message-scroller";
import { useRef, useState } from "react";

const EARLIER = [
  { id: "m1", mine: false, text: "The new office opens on Monday." },
  { id: "m2", mine: true, text: "Is the internet working there?" },
  { id: "m3", mine: false, text: "Yes, since this morning." },
  { id: "m4", mine: true, text: "Good. Then I pack tonight." },
] as const;

const LATEST = [
  { id: "m5", mine: false, text: "Who takes the printer?" },
  { id: "m6", mine: true, text: "I do. It fits in my car." },
  { id: "m7", mine: false, text: "And the plants?" },
  { id: "m8", mine: true, text: "Sofia takes them on Friday." },
  { id: "m9", mine: false, text: "Great. See you on Monday." },
] as const;

export default function MessageScrollerHistory() {
  const [showsEarlier, setShowsEarlier] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const messages = showsEarlier ? [...EARLIER, ...LATEST] : LATEST;

  return (
    <MessageScrollerProvider defaultScrollPosition="start">
      <MessageScroller className="h-56 w-80 rounded-xl border">
        <MessageScrollerViewport ref={viewportRef} aria-label="Chat about the move">
          <MessageScrollerContent className="gap-2 p-3">
            <MessageScrollerItem>
              {showsEarlier ? (
                <Marker variant="separator">
                  <MarkerContent>The start of the chat</MarkerContent>
                </Marker>
              ) : (
                <Button
                  className="w-full"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowsEarlier(true);
                    // The button goes away, so the focus goes to the list, where the arrow keys scroll.
                    viewportRef.current?.focus({ preventScroll: true });
                  }}
                >
                  Show earlier messages
                </Button>
              )}
            </MessageScrollerItem>
            {messages.map((message) => (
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
  );
}
