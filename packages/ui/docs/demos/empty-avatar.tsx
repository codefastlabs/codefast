import { Avatar, AvatarFallback, AvatarGroup } from "@codefast/ui/avatar";
import { Button } from "@codefast/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@codefast/ui/empty";

export default function EmptyAvatar() {
  return (
    <Empty className="w-96">
      <EmptyHeader>
        <EmptyMedia>
          <AvatarGroup>
            <Avatar size="lg">
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
            <Avatar size="lg">
              <AvatarFallback>JR</AvatarFallback>
            </Avatar>
            <Avatar size="lg">
              <AvatarFallback>SN</AvatarFallback>
            </Avatar>
          </AvatarGroup>
        </EmptyMedia>
        <EmptyTitle>No team members</EmptyTitle>
        <EmptyDescription>Invite people to work on this project with you.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center">
        <Button size="sm">Invite people</Button>
        <Button size="sm" variant="outline">
          Copy invite link
        </Button>
      </EmptyContent>
    </Empty>
  );
}
