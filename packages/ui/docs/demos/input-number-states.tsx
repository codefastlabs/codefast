import { Field, FieldError, FieldLabel } from "@codefast/ui/field";
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberField,
  InputNumberIncrement,
  InputNumberStepper,
} from "@codefast/ui/input-number";
import { useId } from "react";

export default function InputNumberStates() {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-wrap gap-6">
      <Field className="w-44" data-disabled>
        <FieldLabel htmlFor={`${id}-seats`}>Seats</FieldLabel>
        <InputNumber defaultValue={5} disabled id={`${id}-seats`} locale="en-US">
          <InputNumberField />
          <InputNumberStepper />
        </InputNumber>
      </Field>
      <Field className="w-44" data-invalid>
        <FieldLabel htmlFor={`${id}-quantity`}>Quantity</FieldLabel>
        <InputNumber
          aria-describedby={errorId}
          aria-invalid
          defaultValue={20}
          id={`${id}-quantity`}
          locale="en-US"
          min={1}
        >
          <InputNumberDecrement />
          <InputNumberField className="text-center" />
          <InputNumberIncrement />
        </InputNumber>
        <FieldError id={errorId}>Only 12 are left in stock.</FieldError>
      </Field>
    </div>
  );
}
