import { Button } from "@codefast/ui/button";
import { PlusIcon } from "lucide-react";

const SIZES = ["xs", "sm", "default", "lg"] as const;

export default function ButtonSizes() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {SIZES.map((size) => (
          <Button key={size} size={size} variant="outline">
            <PlusIcon data-icon="inline-start" />
            Add item
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {SIZES.map((size) => (
          <Button
            key={size}
            aria-label="Add item"
            size={size === "default" ? "icon" : `icon-${size}`}
            variant="outline"
          >
            <PlusIcon />
          </Button>
        ))}
      </div>
    </div>
  );
}
