import { Progress } from "@codefast/ui/progress";
import { useId } from "react";

const FILES_DONE = 7;
const FILES_TOTAL = 12;

export default function ProgressLabel() {
  const id = useId();

  return (
    <div className="flex w-72 flex-col gap-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium" id={id}>
          Uploading files
        </span>
        <span className="text-muted-foreground tabular-nums">
          {FILES_DONE} of {FILES_TOTAL}
        </span>
      </div>
      <Progress
        aria-labelledby={id}
        getValueLabel={(value, max) => `${value.toString()} of ${max.toString()} files`}
        max={FILES_TOTAL}
        value={FILES_DONE}
      />
    </div>
  );
}
