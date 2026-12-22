import { InputNumber, InputNumberField, InputNumberStepper } from "@codefast/ui/input-number";
import { Label } from "@codefast/ui/label";
import { useId } from "react";

export default function InputNumberFormat() {
  const id = useId();

  return (
    <div className="flex flex-wrap gap-6">
      <div className="grid w-44 gap-2">
        <Label htmlFor={`${id}-price`}>Price</Label>
        <InputNumber
          defaultValue={1249.5}
          formatOptions={{ currency: "USD", style: "currency" }}
          id={`${id}-price`}
          locale="en-US"
          min={0}
          step={0.5}
        >
          <InputNumberField />
          <InputNumberStepper />
        </InputNumber>
      </div>
      <div className="grid w-44 gap-2">
        <Label htmlFor={`${id}-discount`}>Discount</Label>
        <InputNumber
          defaultValue={0.15}
          formatOptions={{ style: "percent" }}
          id={`${id}-discount`}
          locale="en-US"
          max={1}
          min={0}
          step={0.05}
        >
          <InputNumberField />
          <InputNumberStepper />
        </InputNumber>
      </div>
    </div>
  );
}
