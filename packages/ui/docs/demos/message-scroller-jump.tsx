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
  useMessageScroller,
} from "@codefast/ui/message-scroller";
import { ArrowUpIcon } from "lucide-react";

const READ = [
  { id: "m1", text: "The tickets for Saturday are booked." },
  { id: "m2", text: "We meet at the station at eight." },
] as const;

const UNREAD = [
  { id: "m3", text: "The train leaves at ten past eight, from platform four." },
  { id: "m4", text: "Bring warm clothes. It is cold at the top, even in July." },
  { id: "m5", text: "And something to eat, because the hut is closed that day." },
] as const;

/** The hook works in any component inside the provider, so the button can sit outside the list. */
function UnreadButton() {
  const { scrollToMessage } = useMessageScroller();

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => {
        scrollToMessage("unread", { behavior: "smooth", scrollMargin: 12 });
      }}
    >
      <ArrowUpIcon data-icon="inline-start" />
      Go to the first unread message
    </Button>
  );
}

function Row({ text }: { readonly text: string }) {
  return (
    <Message>
      <MessageContent>
        <Bubble variant="muted">
          <BubbleContent>{text}</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}

export default function MessageScrollerJump() {
  return (
    <MessageScrollerProvider>
      <div className="flex w-80 flex-col items-center gap-3">
        <UnreadButton />
        <MessageScroller className="h-44 rounded-xl border">
          <MessageScrollerViewport aria-label="Chat about Saturday">
            <MessageScrollerContent className="gap-2 p-3">
              {READ.map((message) => (
                <MessageScrollerItem key={message.id} messageId={message.id}>
                  <Row text={message.text} />
                </MessageScrollerItem>
              ))}
              <MessageScrollerItem messageId="unread">
                <Marker variant="separator">
                  <MarkerContent>3 unread</MarkerContent>
                </Marker>
              </MessageScrollerItem>
              {UNREAD.map((message) => (
                <MessageScrollerItem key={message.id} messageId={message.id}>
                  <Row text={message.text} />
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </div>
    </MessageScrollerProvider>
  );
}
