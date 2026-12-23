import { Progress } from "@codefast/ui/progress";

export default function RestyleBySlot() {
  return (
    <div className="flex w-64 flex-col gap-6">
      <Progress aria-label="Uploading" value={64} />
      <Progress aria-label="Uploaded" className="h-2 *:data-[slot=progress-indicator]:bg-success" value={100} />
    </div>
  );
}
