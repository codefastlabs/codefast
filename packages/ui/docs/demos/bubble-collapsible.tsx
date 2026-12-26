import { Bubble, BubbleContent } from "@codefast/ui/bubble";
import { Button } from "@codefast/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@codefast/ui/collapsible";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";

export default function BubbleCollapsible() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-80 flex-col">
      <Bubble variant="muted">
        <BubbleContent>
          <Collapsible open={open} onOpenChange={setOpen}>
            <p>I read the report. Two of the five screens are hard to use without a mouse.</p>
            <CollapsibleContent className="mt-2 flex flex-col gap-2">
              <p>In the filter menu, the item with the focus looks like the others, so you cannot see where you are.</p>
              <p>In the export dialog, Escape does nothing. The other three screens are fine.</p>
            </CollapsibleContent>
            <CollapsibleTrigger asChild>
              <Button className="mt-2 h-auto p-0 text-muted-foreground" variant="link">
                {open ? "Show less" : "Show more"}
                <ChevronDownIcon className="group-aria-expanded/button:rotate-180" data-icon="inline-end" />
              </Button>
            </CollapsibleTrigger>
          </Collapsible>
        </BubbleContent>
      </Bubble>
    </div>
  );
}
