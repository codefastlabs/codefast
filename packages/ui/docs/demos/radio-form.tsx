import { Button } from "@codefast/ui/button";
import { Label } from "@codefast/ui/label";
import { Radio } from "@codefast/ui/radio";
import { useState } from "react";
import { useForm } from "react-hook-form";

const PLANS = [
  { label: "Starter", value: "starter" },
  { label: "Pro", value: "pro" },
  { label: "Enterprise", value: "enterprise" },
] as const;

export default function RadioForm() {
  const { handleSubmit, register } = useForm({ defaultValues: { plan: "pro" } });
  const [sentPlan, setSentPlan] = useState("nothing yet");

  return (
    <form
      className="flex flex-col items-start gap-4"
      onSubmit={(event) => {
        void handleSubmit(({ plan }) => {
          setSentPlan(plan);
        })(event);
      }}
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium">Plan</legend>
        {PLANS.map((plan) => (
          <Label key={plan.value}>
            <Radio value={plan.value} {...register("plan")} />
            {plan.label}
          </Label>
        ))}
      </fieldset>
      <Button type="submit">Save plan</Button>
      <output className="text-sm text-muted-foreground">Sent: {sentPlan}</output>
    </form>
  );
}
