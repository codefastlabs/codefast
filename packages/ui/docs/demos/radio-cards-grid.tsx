import { RadioCards, RadioCardsItem } from "@codefast/ui/radio-cards";

const PLANS = [
  { description: "1 project, community support", title: "Hobby", value: "hobby" },
  { description: "10 projects, email support", title: "Pro", value: "pro" },
  { description: "Unlimited projects, a support contract", title: "Enterprise", value: "enterprise" },
] as const;

export default function RadioCardsGrid() {
  return (
    <RadioCards
      aria-label="Plan"
      className="grid max-w-xl gap-2 sm:grid-cols-3"
      defaultValue="pro"
      orientation="horizontal"
    >
      {PLANS.map((plan) => (
        <RadioCardsItem key={plan.value} disabled={plan.value === "enterprise"} value={plan.value}>
          <div className="flex flex-col gap-1">
            <span>{plan.title}</span>
            <span className="text-xs leading-snug font-normal text-muted-foreground">{plan.description}</span>
          </div>
        </RadioCardsItem>
      ))}
    </RadioCards>
  );
}
