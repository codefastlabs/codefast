import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@codefast/ui/select";

const FRUITS = ["Apple", "Banana", "Blueberry", "Grapes"] as const;

function FruitSelect({ position }: { readonly position: "item-aligned" | "popper" }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-xs text-muted-foreground">{position}</span>
      <Select defaultValue="banana">
        <SelectTrigger aria-label={`Fruit, ${position}`} className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position={position}>
          {FRUITS.map((fruit) => (
            <SelectItem key={fruit} value={fruit.toLowerCase()}>
              {fruit}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function SelectPosition() {
  return (
    <div className="flex flex-wrap gap-8">
      <FruitSelect position="item-aligned" />
      <FruitSelect position="popper" />
    </div>
  );
}
