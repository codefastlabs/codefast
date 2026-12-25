// #region usage
import { ResizableGroup, ResizablePanel, ResizableSeparator } from "@codefast/ui/resizable";
// #endregion

export default function ResizableUsage() {
  return (
    // #region usage
    <div className="h-44">
      <ResizableGroup orientation="horizontal">
        <ResizablePanel>Files</ResizablePanel>
        <ResizableSeparator aria-label="Files" />
        <ResizablePanel>Editor</ResizablePanel>
      </ResizableGroup>
    </div>
    // #endregion
  );
}
