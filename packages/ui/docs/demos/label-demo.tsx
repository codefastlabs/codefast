// #region usage
import { Checkbox } from "@codefast/ui/checkbox";
import { Label } from "@codefast/ui/label";
import { useId } from "react";
// #endregion

export default function LabelDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <div className="flex items-center gap-2">
      <Checkbox id={id} />
      <Label htmlFor={id}>Accept terms and conditions</Label>
    </div>
    // #endregion
  );
}
