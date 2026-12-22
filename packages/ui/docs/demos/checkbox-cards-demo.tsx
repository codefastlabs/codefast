// #region usage
import { CheckboxCards, CheckboxCardsItem } from "@codefast/ui/checkbox-cards";
// #endregion

export default function CheckboxCardsDemo() {
  return (
    // #region usage
    <CheckboxCards aria-label="Add-ons" className="grid w-80 gap-2" defaultValue={["backups"]}>
      <CheckboxCardsItem aria-label="Daily backups" value="backups">
        <div className="grid gap-1">
          <span>Daily backups</span>
          <span className="leading-snug font-normal text-muted-foreground">Kept for 30 days.</span>
        </div>
      </CheckboxCardsItem>
      <CheckboxCardsItem aria-label="Priority support" value="support">
        <div className="grid gap-1">
          <span>Priority support</span>
          <span className="leading-snug font-normal text-muted-foreground">Replies within four hours.</span>
        </div>
      </CheckboxCardsItem>
    </CheckboxCards>
    // #endregion
  );
}
