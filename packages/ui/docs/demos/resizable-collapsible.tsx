import { ResizableGroup, ResizablePanel, ResizableSeparator } from "@codefast/ui/resizable";

export default function ResizableCollapsible() {
  return (
    <div className="h-44 w-full max-w-md">
      <ResizableGroup className="rounded-lg border" orientation="horizontal">
        <ResizablePanel collapsedSize="0%" collapsible defaultSize="30%" minSize="20%">
          <div className="flex h-full items-center justify-center p-4 text-sm font-medium">Outline</div>
        </ResizablePanel>
        <ResizableSeparator aria-label="Outline" />
        <ResizablePanel defaultSize="70%">
          <div className="flex h-full items-center justify-center p-4 text-center text-sm text-muted-foreground">
            Drag the outline below 10% to collapse it, or focus the line and press Enter.
          </div>
        </ResizablePanel>
      </ResizableGroup>
    </div>
  );
}
