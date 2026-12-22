// #region usage
import { CheckboxGroup, CheckboxGroupItem } from "@codefast/ui/checkbox-group";
import { Label } from "@codefast/ui/label";
// #endregion

export default function CheckboxGroupUsage() {
  return (
    // #region usage
    <CheckboxGroup aria-label="Notify me by" defaultValue={["email"]}>
      <Label>
        <CheckboxGroupItem value="email" />
        Email
      </Label>
      <Label>
        <CheckboxGroupItem value="sms" />
        Text message
      </Label>
    </CheckboxGroup>
    // #endregion
  );
}
