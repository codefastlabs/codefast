import { Badge } from "@codefast/ui/badge";

export default function BadgeStatus() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Badge className="bg-success/10 text-success dark:bg-success/20">Active</Badge>
      <Badge className="bg-warning/10 text-warning dark:bg-warning/20">Pending</Badge>
      <Badge variant="destructive">Failed</Badge>
    </div>
  );
}
