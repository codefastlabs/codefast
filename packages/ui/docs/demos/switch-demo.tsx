// #region usage
import { Label } from "@codefast/ui/label";
import { Switch } from "@codefast/ui/switch";
import { useId } from "react";
// #endregion

export default function SwitchDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <div className="flex items-center gap-2">
      <Switch id={id} />
      <Label htmlFor={id}>Airplane mode</Label>
    </div>
    // #endregion
  );
}
