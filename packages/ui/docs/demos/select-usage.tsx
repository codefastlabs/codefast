// #region usage
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@codefast/ui/select";
// #endregion

export default function SelectUsage() {
  return (
    // #region usage
    <Select>
      <SelectTrigger aria-label="Fruit" className="w-40">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
      </SelectContent>
    </Select>
    // #endregion
  );
}
