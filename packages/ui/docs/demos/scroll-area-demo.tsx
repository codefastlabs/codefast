// #region usage
import { ScrollArea } from "@codefast/ui/scroll-area";
import { Separator } from "@codefast/ui/separator";
// #endregion

// #region usage
const TAGS = Array.from({ length: 40 }, (_, index) => `v1.${String(40 - index)}.0`);
// #endregion

export default function ScrollAreaDemo() {
  return (
    // #region usage
    <ScrollArea className="h-44 w-48 rounded-md border">
      <div className="p-4">
        <h4 className="mb-4 text-sm font-medium">Releases</h4>
        {TAGS.map((tag) => (
          <div key={tag}>
            <div className="text-sm">{tag}</div>
            <Separator className="my-2" />
          </div>
        ))}
      </div>
    </ScrollArea>
    // #endregion
  );
}
