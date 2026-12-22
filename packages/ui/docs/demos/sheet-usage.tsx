// #region usage
import { Button } from "@codefast/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@codefast/ui/sheet";
// #endregion

export default function SheetUsage() {
  return (
    // #region usage
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Open filters</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Narrow the list of projects.</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
    // #endregion
  );
}
