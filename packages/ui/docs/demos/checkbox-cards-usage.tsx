// #region usage
import { CheckboxCards, CheckboxCardsItem } from "@codefast/ui/checkbox-cards";
// #endregion

export default function CheckboxCardsUsage() {
  return (
    // #region usage
    <CheckboxCards aria-label="Add-ons" className="grid gap-2" defaultValue={["backups"]}>
      <CheckboxCardsItem value="backups">Daily backups</CheckboxCardsItem>
      <CheckboxCardsItem value="support">Priority support</CheckboxCardsItem>
    </CheckboxCards>
    // #endregion
  );
}
