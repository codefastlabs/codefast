import { Avatar, AvatarBadge, AvatarFallback } from "@codefast/ui/avatar";
import { CheckIcon } from "lucide-react";

export default function AvatarBadgeDemo() {
  return (
    <div className="flex items-center gap-6">
      <Avatar size="sm">
        <AvatarFallback>AL</AvatarFallback>
        <AvatarBadge>
          <span className="sr-only">Online</span>
        </AvatarBadge>
      </Avatar>
      <Avatar>
        <AvatarFallback>JR</AvatarFallback>
        <AvatarBadge>
          <span className="sr-only">Online</span>
        </AvatarBadge>
      </Avatar>
      <Avatar size="lg">
        <AvatarFallback>SN</AvatarFallback>
        <AvatarBadge>
          <CheckIcon aria-hidden="true" />
          <span className="sr-only">Verified</span>
        </AvatarBadge>
      </Avatar>
    </div>
  );
}
