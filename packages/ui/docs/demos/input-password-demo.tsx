// #region usage
import { InputPassword } from "@codefast/ui/input-password";
import { Label } from "@codefast/ui/label";
import { useId } from "react";
// #endregion

export default function InputPasswordDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <div className="grid w-72 gap-2">
      <Label htmlFor={id}>Password</Label>
      <InputPassword autoComplete="current-password" id={id} />
    </div>
    // #endregion
  );
}
