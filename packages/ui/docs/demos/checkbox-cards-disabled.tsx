import { CheckboxCards, CheckboxCardsItem } from "@codefast/ui/checkbox-cards";

export default function CheckboxCardsDisabled() {
  return (
    <CheckboxCards aria-label="Regions" className="grid w-80 gap-2" defaultValue={["eu-west"]}>
      <CheckboxCardsItem aria-label="Europe West" value="eu-west">
        <span>Europe West</span>
      </CheckboxCardsItem>
      <CheckboxCardsItem aria-label="US East" value="us-east">
        <span>US East</span>
      </CheckboxCardsItem>
      <CheckboxCardsItem aria-label="Asia Pacific" disabled value="ap-south">
        <div className="grid gap-1">
          <span>Asia Pacific</span>
          <span className="leading-snug font-normal text-muted-foreground">Opens next quarter.</span>
        </div>
      </CheckboxCardsItem>
    </CheckboxCards>
  );
}
