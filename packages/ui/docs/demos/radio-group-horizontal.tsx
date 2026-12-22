import { Label } from "@codefast/ui/label";
import { RadioGroup, RadioGroupItem } from "@codefast/ui/radio-group";
import { useId } from "react";

const SIZES = ["Small", "Medium", "Large"] as const;

export default function RadioGroupHorizontal() {
  const id = useId();

  return (
    <RadioGroup aria-label="Size" className="flex-row gap-4" defaultValue="medium" orientation="horizontal">
      {SIZES.map((label) => {
        const value = label.toLowerCase();

        return (
          <div key={value} className="flex items-center gap-2">
            <RadioGroupItem disabled={value === "large"} id={`${id}-${value}`} value={value} />
            <Label htmlFor={`${id}-${value}`}>{label}</Label>
          </div>
        );
      })}
    </RadioGroup>
  );
}
