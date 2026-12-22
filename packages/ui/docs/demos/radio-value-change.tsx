import { Label } from "@codefast/ui/label";
import { Radio } from "@codefast/ui/radio";
import { useId, useState } from "react";

const SIZES = ["Small", "Medium", "Large"] as const;

export default function RadioValueChange() {
  const id = useId();
  const [size, setSize] = useState("medium");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-4" role="radiogroup" aria-label="Size">
        {SIZES.map((label) => {
          const value = label.toLowerCase();

          return (
            <div key={value} className="flex items-center gap-2">
              <Radio
                checked={size === value}
                id={`${id}-${value}`}
                name={`${id}-size`}
                value={value}
                onValueChange={setSize}
              />
              <Label htmlFor={`${id}-${value}`}>{label}</Label>
            </div>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">Selected: {size}</p>
    </div>
  );
}
