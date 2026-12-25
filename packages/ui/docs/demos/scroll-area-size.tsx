import { ScrollArea } from "@codefast/ui/scroll-area";

const SIZES = ["sm", "md", "lg", "none"] as const;
const LINES = Array.from({ length: 12 }, (_, index) => `Line ${String(index + 1)}`);

export default function ScrollAreaSize() {
  return (
    <div className="flex flex-wrap gap-4">
      {SIZES.map((size) => (
        <figure className="flex flex-col gap-2" key={size}>
          <ScrollArea aria-label={`Lines, ${size}`} className="h-32 w-28 rounded-md border" size={size} type="always">
            <div className="p-3 text-sm">
              {LINES.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </ScrollArea>
          <figcaption className="text-xs text-muted-foreground">size="{size}"</figcaption>
        </figure>
      ))}
    </div>
  );
}
