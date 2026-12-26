import { Badge } from "@codefast/ui/badge";
import { RadioCards, RadioCardsItem } from "@codefast/ui/radio-cards";

export default function RadioCardsPrice() {
  return (
    <RadioCards aria-label="Billing period" className="grid w-full max-w-80 gap-2" defaultValue="yearly">
      <RadioCardsItem value="monthly">
        <div className="flex h-5 w-full items-center gap-2">
          <span>Monthly</span>
          <span className="ms-auto font-normal text-muted-foreground">$12</span>
        </div>
      </RadioCardsItem>
      <RadioCardsItem value="yearly">
        <div className="flex h-5 w-full items-center gap-2">
          <span>Yearly</span>
          <Badge variant="outline">2 months free</Badge>
          <span className="ms-auto font-normal text-muted-foreground">$120</span>
        </div>
      </RadioCardsItem>
    </RadioCards>
  );
}
