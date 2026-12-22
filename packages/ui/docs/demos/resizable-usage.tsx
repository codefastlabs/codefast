// #region usage
import { ResizableGroup, ResizablePanel, ResizableSeparator } from "@codefast/ui/resizable";
// #endregion

export default function ResizableUsage() {
  return (
    // #region usage
    <ResizableGroup className="h-44" orientation="horizontal">
      <ResizablePanel>Files</ResizablePanel>
      <ResizableSeparator />
      <ResizablePanel>Editor</ResizablePanel>
    </ResizableGroup>
    // #endregion
  );
}
