import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@codefast/ui/attachment";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@codefast/ui/dialog";
import { DownloadIcon } from "lucide-react";

export default function AttachmentDialog() {
  return (
    <Dialog>
      <Attachment className="w-72">
        <DialogTrigger asChild>
          <AttachmentTrigger aria-label="Open sunset.png" />
        </DialogTrigger>
        <AttachmentMedia variant="image">
          <img alt="" src="/mountains.svg" />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>sunset.png</AttachmentTitle>
          <AttachmentDescription>PNG · 820 KB</AttachmentDescription>
        </AttachmentContent>
        <AttachmentActions>
          <AttachmentAction aria-label="Download sunset.png">
            <DownloadIcon />
          </AttachmentAction>
        </AttachmentActions>
      </Attachment>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>sunset.png</DialogTitle>
          <DialogDescription>PNG · 820 KB</DialogDescription>
        </DialogHeader>
        <img alt="The sun going down behind five rows of mountains" className="rounded-lg" src="/mountains.svg" />
      </DialogContent>
    </Dialog>
  );
}
