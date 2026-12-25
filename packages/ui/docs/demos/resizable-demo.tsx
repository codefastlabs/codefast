import { ResizableGroup, ResizablePanel, ResizableSeparator } from "@codefast/ui/resizable";

export default function ResizableDemo() {
  return (
    <div className="h-44 w-full max-w-80">
      <ResizableGroup className="rounded-lg border" orientation="horizontal">
        <ResizablePanel defaultSize="40%" minSize="20%">
          <div className="flex h-full items-center justify-center p-4 text-sm font-medium">Files</div>
        </ResizablePanel>
        <ResizableSeparator aria-label="Files" withHandle />
        <ResizablePanel defaultSize="60%" minSize="30%">
          <ResizableGroup orientation="vertical">
            <ResizablePanel defaultSize="65%">
              <div className="flex h-full items-center justify-center p-4 text-sm font-medium">Editor</div>
            </ResizablePanel>
            <ResizableSeparator aria-label="Editor" withHandle />
            <ResizablePanel defaultSize="35%">
              <div className="flex h-full items-center justify-center p-4 text-sm font-medium">Terminal</div>
            </ResizablePanel>
          </ResizableGroup>
        </ResizablePanel>
      </ResizableGroup>
    </div>
  );
}
