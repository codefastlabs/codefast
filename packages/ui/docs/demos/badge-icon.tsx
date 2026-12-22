import { Badge } from "@codefast/ui/badge";
import { Spinner } from "@codefast/ui/spinner";
import { ArrowUpRightIcon, BadgeCheckIcon, CircleAlertIcon } from "lucide-react";

export default function BadgeIcon() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Badge variant="secondary">
        <BadgeCheckIcon data-icon="inline-start" />
        Verified
      </Badge>
      <Badge variant="destructive">
        <CircleAlertIcon data-icon="inline-start" />
        Failed
      </Badge>
      <Badge variant="outline">
        Changelog
        <ArrowUpRightIcon data-icon="inline-end" />
      </Badge>
      <Badge variant="secondary">
        <Spinner data-icon="inline-start" />
        Syncing
      </Badge>
    </div>
  );
}
