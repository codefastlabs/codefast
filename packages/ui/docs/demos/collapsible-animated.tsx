import { Button } from "@codefast/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@codefast/ui/collapsible";
import { ChevronDownIcon } from "lucide-react";

export default function CollapsibleAnimated() {
  return (
    <Collapsible className="w-72" defaultOpen>
      <CollapsibleTrigger asChild>
        <Button className="group w-full justify-between" variant="outline">
          Delivery details
          <ChevronDownIcon className="transition-transform group-data-open:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden data-open:animate-collapsible-down data-closed:animate-collapsible-up">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 px-3 pt-3 text-sm">
          <dt className="text-muted-foreground">Address</dt>
          <dd>12 Harbour Street</dd>
          <dt className="text-muted-foreground">Arrives</dt>
          <dd>Friday, before noon</dd>
          <dt className="text-muted-foreground">Parcels</dt>
          <dd>2</dd>
        </dl>
      </CollapsibleContent>
    </Collapsible>
  );
}
