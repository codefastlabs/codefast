// #region usage
import { Button } from "@codefast/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@codefast/ui/hover-card";
// #endregion

export default function HoverCardUsage() {
  return (
    // #region usage
    <HoverCard>
      <HoverCardTrigger asChild>
        <Button asChild variant="link">
          <a href="#maya">@maya</a>
        </Button>
      </HoverCardTrigger>
      <HoverCardContent>Maya Patel designs the billing and onboarding flows.</HoverCardContent>
    </HoverCard>
    // #endregion
  );
}
