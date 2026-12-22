// #region usage
import { Button } from "@codefast/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@codefast/ui/collapsible";
// #endregion

export default function CollapsibleUsage() {
  return (
    // #region usage
    <Collapsible>
      <CollapsibleTrigger asChild>
        <Button variant="outline">Show changed files</Button>
      </CollapsibleTrigger>
      <CollapsibleContent>src/app.tsx</CollapsibleContent>
    </Collapsible>
    // #endregion
  );
}
