// #region usage
import { Label } from "@codefast/ui/label";
import { RadioGroup, RadioGroupItem } from "@codefast/ui/radio-group";
import { useId } from "react";
// #endregion

const DENSITIES = [
  { label: "Default", value: "default" },
  { label: "Comfortable", value: "comfortable" },
  { label: "Compact", value: "compact" },
] as const;

export default function RadioGroupDemo() {
  const id = useId();

  return (
    // #region usage
    <RadioGroup aria-label="Density" defaultValue="comfortable">
      {DENSITIES.map((density) => (
        <div key={density.value} className="flex items-center gap-2">
          <RadioGroupItem id={`${id}-${density.value}`} value={density.value} />
          <Label htmlFor={`${id}-${density.value}`}>{density.label}</Label>
        </div>
      ))}
    </RadioGroup>
    // #endregion
  );
}
