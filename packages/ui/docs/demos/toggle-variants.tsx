import { Toggle } from "@codefast/ui/toggle";
import { BoldIcon, ItalicIcon } from "lucide-react";

export default function ToggleVariants() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle aria-label="Bold" defaultPressed>
        <BoldIcon />
      </Toggle>
      <Toggle aria-label="Italic" variant="outline">
        <ItalicIcon />
      </Toggle>
      <Toggle aria-label="Bold, disabled" disabled>
        <BoldIcon />
      </Toggle>
    </div>
  );
}
