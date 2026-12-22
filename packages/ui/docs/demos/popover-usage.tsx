// #region usage
import { Button } from "@codefast/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@codefast/ui/popover";
// #endregion

export default function PopoverUsage() {
  return (
    // #region usage
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Dimensions</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Dimensions">Set the size of the layer in pixels.</PopoverContent>
    </Popover>
    // #endregion
  );
}
