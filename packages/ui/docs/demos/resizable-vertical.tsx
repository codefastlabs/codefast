import { ResizableGroup, ResizablePanel, ResizableSeparator } from "@codefast/ui/resizable";

export default function ResizableVertical() {
  return (
    <div className="h-56 w-full max-w-80">
      <ResizableGroup className="rounded-lg border" orientation="vertical">
        <ResizablePanel defaultSize="60%" minSize="25%">
          <div className="flex h-full items-center justify-center p-4 text-sm font-medium">Query</div>
        </ResizablePanel>
        <ResizableSeparator aria-label="Query" withHandle />
        <ResizablePanel defaultSize="40%" minSize="25%">
          <div className="flex h-full items-center justify-center p-4 text-sm font-medium">Results</div>
        </ResizablePanel>
      </ResizableGroup>
    </div>
  );
}
