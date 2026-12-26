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
import { XIcon } from "lucide-react";

const PICTURES = [
  { meta: "PNG · 820 KB", name: "sunset.png", src: "/mountains.svg", state: "done" },
  { meta: "Uploading 64%", name: "trail.png", src: "/mountains.svg", state: "uploading" },
  { meta: "SVG · 4 KB", name: "logo.svg", src: "/favicon.svg", state: "done" },
] as const;

export default function AttachmentImages() {
  return (
    <AttachmentGroup className="w-100">
      {PICTURES.map(({ meta, name, src, state }) => (
        <Attachment key={name} orientation="vertical" state={state}>
          <AttachmentTrigger aria-label={`Open ${name}`} />
          <AttachmentMedia variant="image">
            <img alt="" src={src} />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{name}</AttachmentTitle>
            <AttachmentDescription>{meta}</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction aria-label={`Remove ${name}`} variant="secondary">
              <XIcon />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      ))}
    </AttachmentGroup>
  );
}
