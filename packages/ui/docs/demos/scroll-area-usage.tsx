// #region usage
import { ScrollArea } from "@codefast/ui/scroll-area";
// #endregion

export default function ScrollAreaUsage() {
  return (
    // #region usage
    <ScrollArea aria-label="Notes" className="h-44 w-48 rounded-md border">
      <div className="h-96 p-4">Content taller than the area scrolls.</div>
    </ScrollArea>
    // #endregion
  );
}
