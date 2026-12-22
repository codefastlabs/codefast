// #region usage
import { Attachment, AttachmentContent, AttachmentDescription, AttachmentTitle } from "@codefast/ui/attachment";
// #endregion

export default function AttachmentUsage() {
  return (
    // #region usage
    <Attachment>
      <AttachmentContent>
        <AttachmentTitle>quarterly-report.pdf</AttachmentTitle>
        <AttachmentDescription>PDF · 2.4 MB</AttachmentDescription>
      </AttachmentContent>
    </Attachment>
    // #endregion
  );
}
