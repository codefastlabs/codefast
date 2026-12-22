// #region usage
import { Label } from "@codefast/ui/label";
import { Radio } from "@codefast/ui/radio";
// #endregion

export default function RadioUsage() {
  return (
    // #region usage
    <fieldset>
      <legend>Plan</legend>
      <Label>
        <Radio name="plan" value="free" />
        Free
      </Label>
      <Label>
        <Radio name="plan" value="pro" />
        Pro
      </Label>
    </fieldset>
    // #endregion
  );
}
