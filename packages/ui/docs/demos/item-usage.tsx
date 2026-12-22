// #region usage
import { Item, ItemContent, ItemDescription, ItemTitle } from "@codefast/ui/item";
// #endregion

export default function ItemUsage() {
  return (
    // #region usage
    <Item>
      <ItemContent>
        <ItemTitle>Two-factor authentication</ItemTitle>
        <ItemDescription>Require a code from your phone when you sign in.</ItemDescription>
      </ItemContent>
    </Item>
    // #endregion
  );
}
