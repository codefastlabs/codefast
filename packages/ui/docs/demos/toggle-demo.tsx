// #region usage
import { Toggle } from "@codefast/ui/toggle";
import { BookmarkIcon } from "lucide-react";
// #endregion

export default function ToggleDemo() {
  return (
    // #region usage
    <Toggle aria-label="Bookmark" variant="outline">
      <BookmarkIcon />
      Bookmark
    </Toggle>
    // #endregion
  );
}
