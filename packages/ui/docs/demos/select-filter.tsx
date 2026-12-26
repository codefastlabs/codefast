import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@codefast/ui/select";
import { CircleCheckIcon, CircleDashedIcon, CircleDotIcon } from "lucide-react";

const STATUSES = [
  { icon: CircleDashedIcon, label: "Backlog", value: "backlog" },
  { icon: CircleDotIcon, label: "In progress", value: "in-progress" },
  { icon: CircleCheckIcon, label: "Done", value: "done" },
] as const;

export default function SelectFilter() {
  return (
    <Select defaultOpen defaultValue="in-progress">
      <SelectTrigger aria-label="Status" className="w-40" size="sm">
        <SelectValue placeholder="Any status" />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectItem value="">Any status</SelectItem>
        {STATUSES.map((status) => (
          <SelectItem key={status.value} value={status.value}>
            <status.icon />
            {status.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
