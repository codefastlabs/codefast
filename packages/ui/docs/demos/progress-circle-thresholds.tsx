import { ProgressCircle } from "@codefast/ui/progress-circle";
import { useId } from "react";

const THRESHOLDS = [
  { background: "color-mix(in oklab, var(--success) 20%, transparent)", color: "var(--success)", value: 60 },
  { background: "color-mix(in oklab, var(--warning) 20%, transparent)", color: "var(--warning)", value: 85 },
  { background: "color-mix(in oklab, var(--destructive) 20%, transparent)", color: "var(--destructive)", value: 100 },
];

const LOADS = [
  { label: "CPU", value: 38 },
  { label: "Memory", value: 72 },
  { label: "Disk", value: 91 },
];

export default function ProgressCircleThresholds() {
  const id = useId();

  return (
    <div className="flex flex-wrap justify-center gap-8">
      {LOADS.map(({ label, value }) => (
        <div key={label} className="flex flex-col items-center gap-2">
          <ProgressCircle
            aria-labelledby={`${id}-${label}`}
            role="meter"
            showValue
            size="lg"
            thresholds={THRESHOLDS}
            value={value}
          />
          <span className="text-sm text-muted-foreground" id={`${id}-${label}`}>
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
