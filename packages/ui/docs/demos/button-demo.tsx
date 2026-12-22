// #region usage
import { Button } from "@codefast/ui/button";
import { UploadIcon } from "lucide-react";
// #endregion

export default function ButtonDemo() {
  return (
    // #region usage
    <div className="flex flex-wrap items-center gap-2">
      <Button>Save changes</Button>
      <Button variant="outline">Cancel</Button>
      <Button aria-label="Upload file" size="icon" variant="outline">
        <UploadIcon />
      </Button>
    </div>
    // #endregion
  );
}
