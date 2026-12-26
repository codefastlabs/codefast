import { Button } from "@codefast/ui/button";
import { Progress } from "@codefast/ui/progress";
import { useEffect, useId, useState } from "react";

const SIZE_MB = 48;

export default function ProgressUpload() {
  const id = useId();
  const [sent, setSent] = useState(18);
  const [isPaused, setIsPaused] = useState(true);
  const isDone = sent === SIZE_MB;

  // Stands in for the events of a real upload.
  useEffect(() => {
    if (isPaused || isDone) {
      return;
    }

    const timer = setInterval(() => {
      setSent((current) => Math.min(current + 3, SIZE_MB));
    }, 300);

    return () => {
      clearInterval(timer);
    };
  }, [isDone, isPaused]);

  return (
    <div className="flex w-72 flex-col gap-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium" id={id}>
          holiday.mp4
        </span>
        <span className="text-muted-foreground tabular-nums">
          {sent} of {SIZE_MB} MB
        </span>
      </div>
      <Progress
        aria-labelledby={id}
        getValueLabel={(value, max) => `${value.toString()} of ${max.toString()} MB`}
        max={SIZE_MB}
        value={sent}
      />
      <div className="flex min-h-8 items-center justify-between">
        <output className="text-sm">{isDone ? "Upload complete" : null}</output>
        {isDone ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSent(0);
            }}
          >
            Upload again
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setIsPaused(!isPaused);
            }}
          >
            {isPaused ? "Resume" : "Pause"}
          </Button>
        )}
      </div>
    </div>
  );
}
