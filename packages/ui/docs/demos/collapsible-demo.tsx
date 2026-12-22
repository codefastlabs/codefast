// #region usage
import { Button } from "@codefast/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@codefast/ui/collapsible";
import { ChevronsUpDownIcon } from "lucide-react";
// #endregion

export default function CollapsibleDemo() {
  return (
    // #region usage
    <Collapsible className="flex w-72 flex-col gap-2">
      <div className="flex items-center justify-between gap-4 ps-3">
        <span className="text-sm font-medium">3 files changed</span>
        <CollapsibleTrigger asChild>
          <Button aria-label="Show changed files" size="icon-sm" variant="ghost">
            <ChevronsUpDownIcon />
          </Button>
        </CollapsibleTrigger>
      </div>
      <div className="rounded-md border px-3 py-2 font-mono text-sm">src/app.tsx</div>
      <CollapsibleContent className="flex flex-col gap-2">
        <div className="rounded-md border px-3 py-2 font-mono text-sm">src/routes/index.tsx</div>
        <div className="rounded-md border px-3 py-2 font-mono text-sm">package.json</div>
      </CollapsibleContent>
    </Collapsible>
    // #endregion
  );
}
