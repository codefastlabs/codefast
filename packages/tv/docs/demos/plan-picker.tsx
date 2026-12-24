import { tv } from "@codefast/tv";
import { useState } from "react";

const picker = tv({
  slots: {
    base: "m-0 flex w-72 max-w-full flex-col gap-2 border-0 p-0",
    option: "flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm",
    price: "ms-auto text-muted-foreground",
  },
  variants: {
    selected: { true: { option: "border-primary bg-primary/10", price: "font-medium text-foreground" } },
  },
});

const PLANS = [
  { name: "Starter", price: "Free" },
  { name: "Team", price: "$12" },
  { name: "Company", price: "$48" },
] as const;

export default function PlanPicker() {
  const [plan, setPlan] = useState<string>("Team");
  const { base, option, price } = picker();

  return (
    <fieldset className={base()}>
      <legend className="mb-2 text-sm font-medium">Plan</legend>
      {PLANS.map((item) => {
        const selected = item.name === plan;

        return (
          <label className={option({ selected })} key={item.name}>
            <input
              checked={selected}
              className="accent-primary"
              name="plan"
              type="radio"
              onChange={() => {
                setPlan(item.name);
              }}
            />
            {item.name}
            <span className={price({ selected })}>{item.price}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
