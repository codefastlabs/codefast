// #region usage
import { Button } from "@codefast/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@codefast/ui/item";
import { BadgeCheckIcon, ChevronRightIcon } from "lucide-react";
// #endregion

export default function ItemDemo() {
  return (
    // #region usage
    <div className="flex w-80 flex-col gap-3">
      <Item variant="outline">
        <ItemContent>
          <ItemTitle>Two-factor authentication</ItemTitle>
          <ItemDescription>Require a code from your phone when you sign in.</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button size="sm" variant="outline">
            Enable
          </Button>
        </ItemActions>
      </Item>
      <Item asChild size="sm" variant="outline">
        <a href="#profile">
          <ItemMedia variant="icon">
            <BadgeCheckIcon />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Your profile is verified</ItemTitle>
          </ItemContent>
          <ItemActions>
            <ChevronRightIcon className="size-4 rtl:rotate-180" />
          </ItemActions>
        </a>
      </Item>
    </div>
    // #endregion
  );
}
