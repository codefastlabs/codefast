import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@codefast/ui/select";

const TIME_ZONES = [
  {
    label: "North America",
    zones: [
      ["est", "Eastern Standard Time"],
      ["cst", "Central Standard Time"],
      ["mst", "Mountain Standard Time"],
      ["pst", "Pacific Standard Time"],
      ["akst", "Alaska Standard Time"],
      ["hst", "Hawaii Standard Time"],
    ],
  },
  {
    label: "Europe and Africa",
    zones: [
      ["gmt", "Greenwich Mean Time"],
      ["cet", "Central European Time"],
      ["eet", "Eastern European Time"],
      ["west", "Western European Summer Time"],
      ["cat", "Central Africa Time"],
      ["eat", "East Africa Time"],
    ],
  },
  {
    label: "Asia",
    zones: [
      ["ist", "India Standard Time"],
      ["ict", "Indochina Time"],
      ["cst-china", "China Standard Time"],
      ["jst", "Japan Standard Time"],
      ["kst", "Korea Standard Time"],
    ],
  },
  {
    label: "Australia and Pacific",
    zones: [
      ["awst", "Australian Western Standard Time"],
      ["acst", "Australian Central Standard Time"],
      ["aest", "Australian Eastern Standard Time"],
      ["nzst", "New Zealand Standard Time"],
    ],
  },
] as const;

export default function SelectScrollable() {
  return (
    <Select defaultOpen defaultValue="gmt">
      <SelectTrigger aria-label="Time zone" className="w-64">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {TIME_ZONES.map((group) => (
          <SelectGroup key={group.label}>
            <SelectLabel>{group.label}</SelectLabel>
            {group.zones.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
