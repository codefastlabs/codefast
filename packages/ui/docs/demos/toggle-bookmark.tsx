import { Toggle } from "@codefast/ui/toggle";
import { BookmarkIcon } from "lucide-react";
import { useState } from "react";

export default function ToggleBookmark() {
  const [bookmarked, setBookmarked] = useState(true);

  return (
    <Toggle pressed={bookmarked} variant="outline" onPressedChange={setBookmarked}>
      <BookmarkIcon className={bookmarked ? "fill-current" : undefined} />
      Bookmark
    </Toggle>
  );
}
