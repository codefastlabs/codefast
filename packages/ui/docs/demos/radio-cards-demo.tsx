// #region usage
import { RadioCards, RadioCardsItem } from "@codefast/ui/radio-cards";
// #endregion

const SHIPPING = [
  { description: "4 to 10 business days", title: "Standard", value: "standard" },
  { description: "2 to 5 business days", title: "Express", value: "express" },
] as const;

export default function RadioCardsDemo() {
  return (
    // #region usage
    <RadioCards aria-label="Shipping" className="grid w-72 gap-2" defaultValue="standard">
      {SHIPPING.map((option) => (
        <RadioCardsItem key={option.value} value={option.value}>
          <div className="flex flex-col gap-1">
            <span>{option.title}</span>
            <span className="text-xs font-normal text-muted-foreground">{option.description}</span>
          </div>
        </RadioCardsItem>
      ))}
    </RadioCards>
    // #endregion
  );
}
