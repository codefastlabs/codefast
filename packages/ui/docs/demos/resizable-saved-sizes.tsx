import { useHasHydrated } from "@codefast/ui/hooks/use-has-hydrated";
import type { ResizableGroupProps } from "@codefast/ui/resizable";
import { ResizableGroup, ResizablePanel, ResizableSeparator } from "@codefast/ui/resizable";

const STORAGE_KEY = "mail-panel-sizes";

function readSizes(): ResizableGroupProps["defaultLayout"] {
  const saved = localStorage.getItem(STORAGE_KEY);

  return saved === null ? undefined : JSON.parse(saved);
}

export default function ResizableSavedSizes() {
  // False on the server and for the first render in the browser, which has to match it.
  const hasHydrated = useHasHydrated();

  return (
    <div className="h-44 w-full max-w-md">
      <ResizableGroup
        key={hasHydrated ? "saved" : "default"}
        className="rounded-lg border"
        defaultLayout={hasHydrated ? readSizes() : undefined}
        onLayoutChanged={(sizes, { isUserInteraction }) => {
          if (isUserInteraction) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sizes));
          }
        }}
      >
        <ResizablePanel defaultSize="35%" id="mail-list" minSize="20%">
          <div className="flex h-full items-center justify-center p-4 text-sm font-medium">Inbox</div>
        </ResizablePanel>
        <ResizableSeparator aria-label="Inbox" withHandle />
        <ResizablePanel defaultSize="65%" id="mail-message" minSize="30%">
          <div className="flex h-full items-center justify-center p-4 text-center text-sm text-muted-foreground">
            Drag the line, then reload the page.
          </div>
        </ResizablePanel>
      </ResizableGroup>
    </div>
  );
}
