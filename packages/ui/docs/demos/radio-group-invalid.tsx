import { FieldError } from "@codefast/ui/field";
import { Label } from "@codefast/ui/label";
import { RadioGroup, RadioGroupItem } from "@codefast/ui/radio-group";
import { useId } from "react";

const METHODS = ["Email", "Phone", "Post"] as const;

export default function RadioGroupInvalid() {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-3">
      <RadioGroup aria-describedby={errorId} aria-label="Contact method" required>
        {METHODS.map((label) => {
          const value = label.toLowerCase();

          return (
            <div key={value} className="flex items-center gap-2">
              <RadioGroupItem aria-invalid id={`${id}-${value}`} value={value} />
              <Label htmlFor={`${id}-${value}`}>{label}</Label>
            </div>
          );
        })}
      </RadioGroup>
      <FieldError id={errorId}>Please choose how we contact you.</FieldError>
    </div>
  );
}
