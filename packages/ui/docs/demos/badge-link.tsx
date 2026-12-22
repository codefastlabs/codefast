import { Badge } from "@codefast/ui/badge";

export default function BadgeLink() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Badge asChild>
        <a href="#releases">v2.4.0</a>
      </Badge>
      <Badge asChild variant="outline">
        <a href="#issues">12 open issues</a>
      </Badge>
    </div>
  );
}
