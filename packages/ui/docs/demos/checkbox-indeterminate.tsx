import { Checkbox } from "@codefast/ui/checkbox";
import { Label } from "@codefast/ui/label";
import { useId, useState } from "react";

const TOPPINGS = ["Cheese", "Mushrooms", "Olives"] as const;

export default function CheckboxIndeterminate() {
  const id = useId();
  const [selected, setSelected] = useState<ReadonlyArray<string>>(["Cheese"]);

  let allChecked: boolean | "indeterminate" = "indeterminate";

  if (selected.length === TOPPINGS.length) {
    allChecked = true;
  } else if (selected.length === 0) {
    allChecked = false;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Checkbox
          checked={allChecked}
          id={`${id}-all`}
          onCheckedChange={(checked) => {
            setSelected(checked === true ? [...TOPPINGS] : []);
          }}
        />
        <Label htmlFor={`${id}-all`}>All toppings</Label>
      </div>
      <div className="flex flex-col gap-3 ps-6">
        {TOPPINGS.map((topping) => (
          <div key={topping} className="flex items-center gap-2">
            <Checkbox
              checked={selected.includes(topping)}
              id={`${id}-${topping}`}
              onCheckedChange={(checked) => {
                setSelected((previous) =>
                  checked === true ? [...previous, topping] : previous.filter((item) => item !== topping),
                );
              }}
            />
            <Label htmlFor={`${id}-${topping}`}>{topping}</Label>
          </div>
        ))}
      </div>
    </div>
  );
}
