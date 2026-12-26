import { ProgressCircle } from "@codefast/ui/progress-circle";

const SIZES = ["sm", "md", "lg", "xl", "2xl"] as const;

export default function ProgressCircleSizes() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      {SIZES.map((size) => (
        <ProgressCircle key={size} aria-label="Upload" showValue size={size} value={64} />
      ))}
    </div>
  );
}
