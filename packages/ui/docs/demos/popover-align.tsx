import { Button } from "@codefast/ui/button";
import { Popover, PopoverArrow, PopoverContent, PopoverTrigger } from "@codefast/ui/popover";

const ALIGNMENTS = ["start", "center", "end"] as const;

export default function PopoverAlign() {
  return (
    <div className="flex flex-col gap-24">
      {ALIGNMENTS.map((align) => (
        <Popover defaultOpen key={align}>
          <PopoverTrigger asChild>
            <Button className="capitalize" variant="outline">
              {align}
            </Button>
          </PopoverTrigger>
          <PopoverContent align={align} aria-label={`Alignment ${align}`} className="w-48">
            Aligned to the {align} of its trigger.
            <PopoverArrow />
          </PopoverContent>
        </Popover>
      ))}
    </div>
  );
}
