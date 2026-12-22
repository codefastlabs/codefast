// #region usage
import { InputNumber, InputNumberField, InputNumberStepper } from "@codefast/ui/input-number";
import { Label } from "@codefast/ui/label";
import { useId } from "react";
// #endregion

export default function InputNumberDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <div className="grid w-48 gap-2">
      <Label htmlFor={id}>Seats</Label>
      <InputNumber defaultValue={3} id={id} locale="en-US" max={50} min={1}>
        <InputNumberField />
        <InputNumberStepper />
      </InputNumber>
    </div>
    // #endregion
  );
}
