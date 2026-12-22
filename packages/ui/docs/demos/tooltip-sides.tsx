import { Button } from "@codefast/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@codefast/ui/tooltip";

const SIDES = ["top", "right", "left", "bottom"] as const;

export default function TooltipSides() {
  return (
    <TooltipProvider>
      <div className="flex flex-col gap-4">
        {SIDES.map((side) => (
          <Tooltip defaultOpen key={side}>
            <TooltipTrigger asChild>
              <Button className="capitalize" variant="outline">
                {side}
              </Button>
            </TooltipTrigger>
            <TooltipContent side={side}>On the {side}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
