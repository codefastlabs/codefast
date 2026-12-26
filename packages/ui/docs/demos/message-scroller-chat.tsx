import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@codefast/ui/attachment";
import { Avatar, AvatarFallback } from "@codefast/ui/avatar";
import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@codefast/ui/input-group";
import { Marker, MarkerContent } from "@codefast/ui/marker";
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageHeader } from "@codefast/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@codefast/ui/message-scroller";
import { ArrowUpIcon, FileTextIcon } from "lucide-react";
import { useState } from "react";

interface Turn {
  readonly file?: string;
  readonly id: string;
  readonly mine: boolean;
  readonly text: string;
}

const TURNS: ReadonlyArray<Turn> = [
  { id: "t1", mine: false, text: "Is the deploy still slow?" },
  { file: "deploy.log", id: "t2", mine: true, text: "Yes. Here is the log." },
  { id: "t3", mine: false, text: "Thanks, I will read it." },
];

const REPLY =
  "The install step waits for the registry, so the deploy waits with it. Start it again in a few minutes. If it is still slow then, send me the new log.";

/** Stands in for your server, which sends the reply a word at a time. Gives back the text so far. */
async function* streamReply(): AsyncGenerator<string> {
  const words = REPLY.split(" ");

  for (const index of words.keys()) {
    await new Promise((resolve) => {
      setTimeout(resolve, 80);
    });

    yield words.slice(0, index + 1).join(" ");
  }
}

export default function MessageScrollerChat() {
  const [turns, setTurns] = useState(TURNS);
  const [draft, setDraft] = useState("");
  const [isReplying, setIsReplying] = useState(false);

  async function send() {
    const id = crypto.randomUUID();

    setTurns((current) => [...current, { id: crypto.randomUUID(), mine: true, text: draft.trim() }]);
    setDraft("");
    setIsReplying(true);

    for await (const text of streamReply()) {
      setTurns((current) => [...current.filter((turn) => turn.id !== id), { id, mine: false, text }]);
    }

    setIsReplying(false);
  }

  return (
    <div className="flex h-104 w-80 flex-col rounded-xl border">
      <MessageScrollerProvider autoScroll>
        <MessageScroller>
          <MessageScrollerViewport aria-label="Chat with Ada">
            <MessageScrollerContent aria-busy={isReplying} className="gap-4 p-3">
              <MessageScrollerItem>
                <Marker variant="separator">
                  <MarkerContent>Today</MarkerContent>
                </Marker>
              </MessageScrollerItem>
              {turns.map((turn) => (
                <MessageScrollerItem key={turn.id} isScrollAnchor={turn.mine} messageId={turn.id}>
                  {turn.mine ? (
                    <Message align="end">
                      <MessageContent>
                        <Bubble>
                          <BubbleContent>{turn.text}</BubbleContent>
                        </Bubble>
                        {turn.file === undefined ? null : (
                          <Attachment size="sm">
                            <AttachmentMedia>
                              <FileTextIcon />
                            </AttachmentMedia>
                            <AttachmentContent>
                              <AttachmentTitle>{turn.file}</AttachmentTitle>
                              <AttachmentDescription>12 KB</AttachmentDescription>
                            </AttachmentContent>
                          </Attachment>
                        )}
                        <MessageFooter>Sent</MessageFooter>
                      </MessageContent>
                    </Message>
                  ) : (
                    <Message>
                      <MessageAvatar aria-hidden>
                        <Avatar>
                          <AvatarFallback>AL</AvatarFallback>
                        </Avatar>
                      </MessageAvatar>
                      <MessageContent>
                        <MessageHeader>Ada Lovelace</MessageHeader>
                        <Bubble variant="muted">
                          <BubbleContent>{turn.text}</BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  )}
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      <form
        className="border-t p-2"
        onSubmit={(event) => {
          event.preventDefault();

          if (draft.trim() !== "" && !isReplying) {
            void send();
          }
        }}
      >
        <InputGroup>
          <InputGroupInput
            aria-label="Message to Ada"
            autoComplete="off"
            placeholder="Write a message"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton aria-label="Send" size="icon-xs" type="submit" variant="default">
              <ArrowUpIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  );
}
