// #region usage
import { Input } from "@codefast/ui/input";
import { Label } from "@codefast/ui/label";
import { useId } from "react";
// #endregion

export default function InputDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <div className="grid w-72 gap-2">
      <Label htmlFor={id}>Email</Label>
      <Input autoComplete="email" id={id} placeholder="you@example.com" type="email" />
    </div>
    // #endregion
  );
}
