import { Toggle } from "@codefast/ui/toggle";
import { ItalicIcon } from "lucide-react";

const SIZES = ["sm", "default", "lg"] as const;

export default function ToggleSizes() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {SIZES.map((size) => (
        <Toggle key={size} aria-label={`Italic, ${size}`} size={size} variant="outline">
          <ItalicIcon />
        </Toggle>
      ))}
    </div>
  );
}
