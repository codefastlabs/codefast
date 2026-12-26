import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@codefast/ui/attachment";
import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Message, MessageContent, MessageGroup } from "@codefast/ui/message";
import { DownloadIcon, FileTextIcon } from "lucide-react";

export default function MessageFile() {
  return (
    <MessageGroup className="w-80 gap-4">
      <Message align="end">
        <MessageContent>
          <Attachment orientation="vertical">
            <AttachmentMedia variant="image">
              <img alt="The sun going down behind mountains" src="/mountains.svg" />
            </AttachmentMedia>
          </Attachment>
          <Bubble>
            <BubbleContent>Can you put this on the cover of the guide?</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <Bubble variant="muted">
            <BubbleContent>Done. Here is the new version.</BubbleContent>
          </Bubble>
          <Attachment>
            <AttachmentMedia>
              <FileTextIcon />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>hiking-guide.pdf</AttachmentTitle>
              <AttachmentDescription>PDF · 2.4 MB</AttachmentDescription>
            </AttachmentContent>
            <AttachmentActions>
              <AttachmentAction aria-label="Download hiking-guide.pdf">
                <DownloadIcon />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}
