// #region usage
import { Avatar, AvatarFallback } from "@codefast/ui/avatar";
import { Button } from "@codefast/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@codefast/ui/hover-card";
// #endregion

export default function HoverCardDemo() {
  return (
    // #region usage
    <HoverCard>
      <HoverCardTrigger asChild>
        <Button asChild variant="link">
          <a href="#maya">@maya</a>
        </Button>
      </HoverCardTrigger>
      <HoverCardContent>
        <div className="flex gap-3">
          <Avatar size="lg">
            <AvatarFallback>MP</AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-1">
            <p className="font-medium">Maya Patel</p>
            <p>Designs the billing and onboarding flows.</p>
            <p className="text-xs text-muted-foreground">Joined March 2024</p>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
    // #endregion
  );
}
