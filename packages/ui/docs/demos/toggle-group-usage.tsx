// #region usage
import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";
// #endregion

export default function ToggleGroupUsage() {
  return (
    // #region usage
    <ToggleGroup aria-label="View" type="single">
      <ToggleGroupItem value="list">List</ToggleGroupItem>
      <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
    </ToggleGroup>
    // #endregion
  );
}
