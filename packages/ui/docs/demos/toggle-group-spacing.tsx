import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";

const VIEWS = ["Day", "Week", "Month"] as const;

export default function ToggleGroupSpacing() {
  return (
    <div className="flex flex-wrap items-start gap-8">
      <ToggleGroup aria-label="Calendar view" defaultValue="week" spacing={0} type="single" variant="outline">
        {VIEWS.map((view) => (
          <ToggleGroupItem key={view} value={view.toLowerCase()}>
            {view}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ToggleGroup
        aria-label="Calendar view, vertical"
        defaultValue="week"
        orientation="vertical"
        size="sm"
        spacing={0}
        type="single"
        variant="outline"
      >
        {VIEWS.map((view) => (
          <ToggleGroupItem key={view} value={view.toLowerCase()}>
            {view}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
