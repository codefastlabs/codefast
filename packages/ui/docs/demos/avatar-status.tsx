import { Avatar, AvatarBadge, AvatarFallback } from "@codefast/ui/avatar";

const PEOPLE = [
  { color: "bg-success", initials: "AL", status: "Online" },
  { color: "bg-warning", initials: "JR", status: "Away" },
  { color: "bg-muted-foreground", initials: "SN", status: "Offline" },
] as const;

export default function AvatarStatus() {
  return (
    <div className="flex items-center gap-6">
      {PEOPLE.map(({ color, initials, status }) => (
        <Avatar key={initials} size="lg">
          <AvatarFallback>{initials}</AvatarFallback>
          <AvatarBadge className={color}>
            <span className="sr-only">{status}</span>
          </AvatarBadge>
        </Avatar>
      ))}
    </div>
  );
}
