// #region usage
import { Label } from "@codefast/ui/label";
import { Radio } from "@codefast/ui/radio";
import { useId } from "react";
// #endregion

const PLANS = [
  { label: "Starter", value: "starter" },
  { label: "Pro", value: "pro" },
  { label: "Enterprise", value: "enterprise" },
] as const;

export default function RadioDemo() {
  const id = useId();

  return (
    // #region usage
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-sm font-medium">Plan</legend>
      {PLANS.map((plan) => (
        <div key={plan.value} className="flex items-center gap-2">
          <Radio
            defaultChecked={plan.value === "pro"}
            id={`${id}-${plan.value}`}
            name={`${id}-plan`}
            value={plan.value}
          />
          <Label htmlFor={`${id}-${plan.value}`}>{plan.label}</Label>
        </div>
      ))}
    </fieldset>
    // #endregion
  );
}
