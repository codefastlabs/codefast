// #region usage
import { RadioCards, RadioCardsItem } from "@codefast/ui/radio-cards";
// #endregion

export default function RadioCardsUsage() {
  return (
    // #region usage
    <RadioCards aria-label="Shipping" defaultValue="standard">
      <RadioCardsItem value="standard">Standard</RadioCardsItem>
      <RadioCardsItem value="express">Express</RadioCardsItem>
    </RadioCards>
    // #endregion
  );
}
