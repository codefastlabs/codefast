import { InputNumber, InputNumberField, InputNumberStepper } from "@codefast/ui/input-number";
import { Label } from "@codefast/ui/label";
import { useId } from "react";

export default function InputNumberUnit() {
  const id = useId();

  return (
    <div className="grid w-44 gap-2">
      <Label htmlFor={id}>Weight</Label>
      <InputNumber defaultValue={72} formatOptions={{ style: "unit", unit: "kilogram" }} id={id} locale="en-US" min={0}>
        <InputNumberField />
        <InputNumberStepper />
      </InputNumber>
    </div>
  );
}
