import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Button } from "@codefast/ui/button";
import { Message, MessageContent } from "@codefast/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@codefast/ui/message-scroller";
import { useState } from "react";

const REPLIES = [
  "Checking the logs now.",
  "The cache key changed after the upgrade.",
  "Clearing the cache fixes it locally.",
  "Pushing the change to CI.",
  "CI is green again.",
] as const;

interface Turn {
  readonly id: string;
  readonly text: string;
}

export default function MessageScrollerAutoScroll() {
  const [turns, setTurns] = useState<ReadonlyArray<Turn>>([{ id: "turn-0", text: "Why is the deploy slow today?" }]);

  function addReply() {
    setTurns((current) => [
      ...current,
      { id: `turn-${current.length}`, text: REPLIES[(current.length - 1) % REPLIES.length] ?? "" },
    ]);
  }

  return (
    <div className="flex w-80 flex-col gap-3">
      <MessageScrollerProvider autoScroll>
        <MessageScroller className="h-44 rounded-xl border">
          <MessageScrollerViewport aria-label="Deploy conversation">
            <MessageScrollerContent className="gap-2 p-3">
              {turns.map((turn, index) => (
                <MessageScrollerItem key={turn.id} messageId={turn.id}>
                  <Message align={index === 0 ? "end" : "start"}>
                    <MessageContent>
                      <Bubble variant={index === 0 ? "default" : "muted"}>
                        <BubbleContent>{turn.text}</BubbleContent>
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
      <Button className="self-start" onClick={addReply} size="sm" variant="outline">
        Add a reply
      </Button>
    </div>
  );
}
