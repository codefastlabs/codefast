import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@codefast/ui/attachment";
import { FileImageIcon, FileSpreadsheetIcon, FileTextIcon, XIcon } from "lucide-react";

const FILES = [
  { icon: FileImageIcon, meta: "PNG · 820 KB", name: "floor-plan.png" },
  { icon: FileSpreadsheetIcon, meta: "XLSX · 64 KB", name: "budget.xlsx" },
  { icon: FileTextIcon, meta: "PDF · 2.4 MB", name: "proposal.pdf" },
  { icon: FileTextIcon, meta: "TXT · 3 KB", name: "notes.txt" },
] as const;

export default function AttachmentGroupDemo() {
  return (
    <AttachmentGroup className="w-80">
      {FILES.map(({ icon: Icon, meta, name }) => (
        <Attachment key={name} orientation="vertical">
          <AttachmentTrigger aria-label={`Open ${name}`} />
          <AttachmentMedia>
            <Icon />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{name}</AttachmentTitle>
            <AttachmentDescription>{meta}</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction aria-label={`Remove ${name}`}>
              <XIcon />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      ))}
    </AttachmentGroup>
  );
}
