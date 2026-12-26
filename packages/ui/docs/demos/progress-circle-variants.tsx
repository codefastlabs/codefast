import { ProgressCircle } from "@codefast/ui/progress-circle";

export default function ProgressCircleVariants() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <ProgressCircle aria-label="Upload" showValue size="lg" thickness="thin" value={40} />
      <ProgressCircle aria-label="Upload" showValue size="lg" thickness="thick" value={40} />
      <ProgressCircle
        aria-label="Storage used"
        formatValue={(value) => `${value.toString()} GB`}
        max={50}
        role="meter"
        showValue
        size="xl"
        value={46}
        variant="destructive"
      />
    </div>
  );
}
