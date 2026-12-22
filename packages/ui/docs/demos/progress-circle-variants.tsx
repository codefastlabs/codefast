import { ProgressCircle } from "@codefast/ui/progress-circle";

const STORAGE_USED_GB = 46;
const STORAGE_TOTAL_GB = 50;

export default function ProgressCircleVariants() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <ProgressCircle showValue size="lg" thickness="thin" value={40} />
      <ProgressCircle showValue size="lg" thickness="thick" value={40} />
      <ProgressCircle
        aria-label="Storage used"
        max={STORAGE_TOTAL_GB}
        renderLabel={({ value }) => <span>{value} GB</span>}
        size="xl"
        value={STORAGE_USED_GB}
        variant="destructive"
      />
    </div>
  );
}
