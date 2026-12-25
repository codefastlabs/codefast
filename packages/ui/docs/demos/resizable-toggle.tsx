import { Button } from "@codefast/ui/button";
import { ResizableGroup, ResizablePanel, ResizableSeparator, usePanelRef } from "@codefast/ui/resizable";
import { useState } from "react";

export default function ResizableToggle() {
  const filesRef = usePanelRef();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          if (isCollapsed) {
            filesRef.current?.expand();
          } else {
            filesRef.current?.collapse();
          }
        }}
      >
        {isCollapsed ? "Show files" : "Hide files"}
      </Button>
      <div className="h-40 w-full">
        <ResizableGroup className="rounded-lg border">
          <ResizablePanel
            collapsible
            defaultSize="35%"
            minSize="20%"
            panelRef={filesRef}
            onResize={() => setIsCollapsed(filesRef.current?.isCollapsed() ?? false)}
          >
            <div className="flex h-full items-center justify-center p-4 text-sm font-medium">Files</div>
          </ResizablePanel>
          <ResizableSeparator aria-label="Files" />
          <ResizablePanel defaultSize="65%">
            <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">Editor</div>
          </ResizablePanel>
        </ResizableGroup>
      </div>
    </div>
  );
}
