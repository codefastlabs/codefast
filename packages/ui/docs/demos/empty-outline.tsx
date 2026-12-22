import { Button } from "@codefast/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@codefast/ui/empty";
import { UploadIcon } from "lucide-react";

export default function EmptyOutline() {
  return (
    <Empty className="w-96 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UploadIcon />
        </EmptyMedia>
        <EmptyTitle>No files</EmptyTitle>
        <EmptyDescription>Upload a file to share it with your team.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm" variant="outline">
          Upload files
        </Button>
      </EmptyContent>
    </Empty>
  );
}
