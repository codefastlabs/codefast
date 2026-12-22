import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@codefast/ui/attachment";
import { FileTextIcon } from "lucide-react";

const SIZES = ["default", "sm", "xs"] as const;

export default function AttachmentSizes() {
  return (
    <div className="flex w-72 flex-col gap-2">
      {SIZES.map((size) => (
        <Attachment key={size} className="w-full" size={size}>
          <AttachmentMedia>
            <FileTextIcon />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>release-notes.pdf</AttachmentTitle>
            <AttachmentDescription>size=&quot;{size}&quot;</AttachmentDescription>
          </AttachmentContent>
        </Attachment>
      ))}
    </div>
  );
}
