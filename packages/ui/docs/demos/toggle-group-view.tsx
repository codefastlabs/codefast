import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";
import { ListIcon, SquareKanbanIcon } from "lucide-react";
import { useState } from "react";

export default function ToggleGroupView() {
  const [view, setView] = useState("list");

  return (
    <div className="flex flex-col items-center gap-3">
      <ToggleGroup
        aria-label="View"
        type="single"
        value={view}
        variant="outline"
        onValueChange={(value) => {
          // Pressing the pressed item again gives an empty string, which is no view.
          if (value) {
            setView(value);
          }
        }}
      >
        <ToggleGroupItem value="list">
          <ListIcon />
          List
        </ToggleGroupItem>
        <ToggleGroupItem value="board">
          <SquareKanbanIcon />
          Board
        </ToggleGroupItem>
      </ToggleGroup>
      <p className="text-sm text-muted-foreground">The tasks are shown as a {view}.</p>
    </div>
  );
}
