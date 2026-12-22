// #region usage
import { Label } from "@codefast/ui/label";
import { RadioGroup, RadioGroupItem } from "@codefast/ui/radio-group";
// #endregion

export default function RadioGroupUsage() {
  return (
    // #region usage
    <RadioGroup aria-label="Density" defaultValue="comfortable">
      <Label>
        <RadioGroupItem value="comfortable" />
        Comfortable
      </Label>
      <Label>
        <RadioGroupItem value="compact" />
        Compact
      </Label>
    </RadioGroup>
    // #endregion
  );
}
