// #region usage
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@codefast/ui/context-menu";
// #endregion

export default function ContextMenuUsage() {
  return (
    // #region usage
    <ContextMenu>
      <ContextMenuTrigger>Right-click here</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Back</ContextMenuItem>
        <ContextMenuItem>Reload</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
    // #endregion
  );
}
