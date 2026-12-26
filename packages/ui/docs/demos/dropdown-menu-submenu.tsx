import { Button } from "@codefast/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
import { MailIcon, MessageSquareIcon, UserPlusIcon } from "lucide-react";
import { useState } from "react";

export default function DropdownMenuSubmenu() {
  // Open from the start only to show it here. Leave `open` out in your own menu: one that opens together with its
  // submenu does not take the arrow keys.
  const [isInviteOpen, setIsInviteOpen] = useState(true);

  return (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">Team</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44">
        <DropdownMenuItem>Members</DropdownMenuItem>
        <DropdownMenuSub open={isInviteOpen} onOpenChange={setIsInviteOpen}>
          <DropdownMenuSubTrigger>
            <UserPlusIcon />
            Invite people
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>
              <MailIcon />
              Email
            </DropdownMenuItem>
            <DropdownMenuItem>
              <MessageSquareIcon />
              Message
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem>New team</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
