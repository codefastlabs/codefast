import { InputNumber, InputNumberDecrement, InputNumberField, InputNumberIncrement } from "@codefast/ui/input-number";
import { Label } from "@codefast/ui/label";
import { useId } from "react";

export default function InputNumberSplit() {
  const id = useId();

  return (
    <div className="grid w-40 gap-2">
      <Label htmlFor={id}>Quantity</Label>
      <InputNumber
        decrementLabel="Remove one"
        defaultValue={1}
        id={id}
        incrementLabel="Add one"
        locale="en-US"
        max={9}
        min={0}
      >
        <InputNumberDecrement />
        <InputNumberField className="text-center" />
        <InputNumberIncrement />
      </InputNumber>
    </div>
  );
}
