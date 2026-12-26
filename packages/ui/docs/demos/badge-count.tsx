import { Badge } from "@codefast/ui/badge";
import { Button } from "@codefast/ui/button";
import { MailIcon } from "lucide-react";

export default function BadgeCount() {
  return (
    <div className="flex flex-wrap items-center gap-10">
      <p className="flex items-center gap-2 text-sm font-medium">
        Drafts
        <Badge variant="secondary">3</Badge>
      </p>
      <Button className="relative" size="icon" variant="outline">
        <MailIcon />
        <Badge className="absolute -inset-e-5 -top-3">99+</Badge>
        <span className="sr-only">unread messages</span>
      </Button>
    </div>
  );
}
